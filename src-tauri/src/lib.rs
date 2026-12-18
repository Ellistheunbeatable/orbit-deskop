use serde_json::{Value, json};
use std::time::Duration;
use tauri::{Manager, PhysicalPosition, PhysicalSize};

const OLLAMA_URL: &str = "http://127.0.0.1:11434";
const MAX_PROMPT_BYTES: usize = 48_000;

fn ollama_client() -> Result<reqwest::Client, String> {
    reqwest::Client::builder()
        .connect_timeout(Duration::from_secs(2))
        .timeout(Duration::from_secs(120))
        .build()
        .map_err(|e| format!("Could not create local AI client: {e}"))
}

/// Checks the user's local Ollama service. Orbit never probes arbitrary hosts.
#[tauri::command]
async fn ollama_list_models() -> Result<Vec<String>, String> {
    let response = ollama_client()?
        .get(format!("{OLLAMA_URL}/api/tags"))
        .send()
        .await
        .map_err(|_| {
            "Ollama is not running on this PC. Install/start Ollama, then try again.".to_string()
        })?;
    if !response.status().is_success() {
        return Err(format!("Ollama returned HTTP {}.", response.status()));
    }
    let body: Value = response
        .json()
        .await
        .map_err(|e| format!("Invalid Ollama response: {e}"))?;
    let models = body
        .get("models")
        .and_then(Value::as_array)
        .ok_or("Ollama did not return a model list.")?;
    Ok(models
        .iter()
        .filter_map(|m| m.get("name").and_then(Value::as_str).map(str::to_owned))
        .collect())
}

/// Sends text to a model on loopback only; no cloud endpoint or image data is sent.
#[tauri::command]
async fn ollama_chat(model: String, prompt: String) -> Result<String, String> {
    let model = model.trim();
    if model.is_empty()
        || model.len() > 160
        || !model
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || ".:_-/".contains(c))
    {
        return Err("Choose a valid installed model name.".into());
    }
    let prompt = prompt.trim();
    if prompt.is_empty() || prompt.len() > MAX_PROMPT_BYTES {
        return Err("Enter a message under 48,000 bytes.".into());
    }
    let response = ollama_client()?
        .post(format!("{OLLAMA_URL}/api/chat"))
        .json(&json!({
          "model": model,
          "messages": [{ "role": "user", "content": prompt }],
          "stream": false
        }))
        .send()
        .await
        .map_err(|_| {
            "Could not reach local Ollama. Check that it is running and the model is installed."
                .to_string()
        })?;
    if !response.status().is_success() {
        let status = response.status();
        let detail = response.text().await.unwrap_or_default();
        return Err(format!(
            "Ollama error {status}: {}",
            detail.chars().take(400).collect::<String>()
        ));
    }
    let body: Value = response
        .json()
        .await
        .map_err(|e| format!("Invalid Ollama response: {e}"))?;
    body.pointer("/message/content")
        .and_then(Value::as_str)
        .map(str::to_owned)
        .ok_or_else(|| "Ollama returned an empty response.".to_string())
}

fn supports_capture_exclusion(build: u32) -> bool {
    build >= 19041
}

/// Keep the native notch centered against the primary monitor in physical pixels.
/// Window dimensions are CSS/logical pixels; Tauri applies the monitor scale factor.
fn place_notch(app: &tauri::AppHandle, expanded: bool) -> Result<(), String> {
    let window = app
        .get_webview_window("main")
        .ok_or("Orbit window was not found.")?;
    let monitor = window
        .primary_monitor()
        .map_err(|e| format!("Could not inspect the display: {e}"))?
        .ok_or("Windows did not report a primary display.")?;
    let scale = monitor.scale_factor();
    let logical_width = if expanded { 360.0 } else { 260.0 };
    let logical_height = if expanded { 260.0 } else { 52.0 };
    let width = (logical_width * scale).round() as u32;
    let height = (logical_height * scale).round() as u32;
    let origin = monitor.position();
    let monitor_size = monitor.size();
    let x = origin.x + ((monitor_size.width as i32 - width as i32) / 2);
    window
        .set_size(PhysicalSize::new(width, height))
        .map_err(|e| format!("Could not resize Orbit notch: {e}"))?;
    window
        .set_position(PhysicalPosition::new(x, origin.y))
        .map_err(|e| format!("Could not position Orbit notch: {e}"))?;
    Ok(())
}

#[tauri::command]
fn set_notch_expanded(app: tauri::AppHandle, expanded: bool) -> Result<(), String> {
    place_notch(&app, expanded)
}

#[cfg(test)]
mod tests {
    use super::supports_capture_exclusion;

    #[test]
    fn capture_exclusion_requires_windows_10_2004_or_newer() {
        assert!(!supports_capture_exclusion(19040));
        assert!(supports_capture_exclusion(19041));
        assert!(supports_capture_exclusion(22000));
    }
}

/// Toggles capture exclusion on Orbit's own top-level window. Windows 10 2004+
/// and Windows 11 support WDA_EXCLUDEFROMCAPTURE. This is best-effort privacy,
/// not DRM: external cameras and some capture paths can still record the display.
#[tauri::command]
fn set_capture_exclusion(app: tauri::AppHandle, exclude: bool) -> Result<bool, String> {
    #[cfg(target_os = "windows")]
    {
        use raw_window_handle::{HasWindowHandle, RawWindowHandle};
        use std::ffi::c_void;
        #[repr(C)]
        struct OsVersionInfoW {
            size: u32,
            major: u32,
            minor: u32,
            build: u32,
            platform: u32,
            service_pack: [u16; 128],
        }
        #[link(name = "ntdll")]
        unsafe extern "system" {
            fn RtlGetVersion(info: *mut OsVersionInfoW) -> i32;
        }
        let mut os = OsVersionInfoW {
            size: std::mem::size_of::<OsVersionInfoW>() as u32,
            major: 0,
            minor: 0,
            build: 0,
            platform: 0,
            service_pack: [0; 128],
        };
        let status = unsafe { RtlGetVersion(&mut os) };
        if status != 0 || !supports_capture_exclusion(os.build) {
            return Err(
                "Meeting privacy requires Windows 10 version 2004 (build 19041) or later.".into(),
            );
        }
        #[link(name = "user32")]
        unsafe extern "system" {
            fn SetWindowDisplayAffinity(hwnd: *mut c_void, affinity: u32) -> i32;
            fn GetWindowDisplayAffinity(hwnd: *mut c_void, affinity: *mut u32) -> i32;
        }
        let window = app
            .get_webview_window("main")
            .ok_or("Orbit main window was not found.")?;
        let handle = window
            .window_handle()
            .map_err(|e| format!("Could not read the Windows window handle: {e}"))?;
        let hwnd = match handle.as_raw() {
            RawWindowHandle::Win32(raw) => raw.hwnd.get() as *mut c_void,
            _ => return Err("Orbit did not receive a Win32 window handle.".into()),
        };
        const WDA_NONE: u32 = 0x00000000;
        const WDA_EXCLUDEFROMCAPTURE: u32 = 0x00000011;
        let requested = if exclude {
            WDA_EXCLUDEFROMCAPTURE
        } else {
            WDA_NONE
        };
        let set = unsafe { SetWindowDisplayAffinity(hwnd, requested) };
        if set == 0 {
            return Err(format!(
                "Windows could not change Orbit's capture visibility: {}",
                std::io::Error::last_os_error()
            ));
        }
        let mut actual = u32::MAX;
        let read = unsafe { GetWindowDisplayAffinity(hwnd, &mut actual) };
        if read == 0 || actual != requested {
            return Err("Windows did not confirm the requested capture visibility.".into());
        }
        Ok(exclude)
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = (app, exclude);
        Err("Capture exclusion is only available in the Windows desktop app.".into())
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            ollama_list_models,
            ollama_chat,
            set_capture_exclusion,
            set_notch_expanded
        ])
        .setup(|app| {
            if let Some(window) = app.get_webview_window("main") {
                window.set_decorations(false)?;
                window.set_always_on_top(true)?;
                window.set_resizable(false)?;
                window.set_skip_taskbar(true)?;
                window.set_shadow(false)?;
                place_notch(app.handle(), false).map_err(std::io::Error::other)?;
                window.show()?;
                window.set_focus()?;
            }
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while building tauri application");
}
