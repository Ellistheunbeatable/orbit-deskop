# Third-party notices

Orbit packages local English OCR assets for offline recognition.

- **Tesseract.js** — Apache License 2.0. https://github.com/naptha/tesseract.js
- **tesseract.js-core** — Apache License 2.0. https://github.com/naptha/tesseract.js-core
- **@tesseract.js-data/eng** — MIT license. English trained data package from the Tesseract.js project. https://github.com/naptha/tessdata

The English model data is copied into `public/ocr/` at build/dev startup from the pinned npm dependency. No screen image is uploaded by Orbit's OCR code; recognition executes in the client runtime. Review dependency and model licenses before adding additional language data.
