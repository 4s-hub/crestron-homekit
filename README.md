# CP4 license form

Submit downloads a PDF with name, project, processor serial, optional notes and the signed key. The form also displays the full key for copying into SIMPL. Issuance is free with no approval or checkout. The application keeps no submission database. The serial alone is signed, using the CP4-HOMEKIT-V2 format.

## Deploy

1. Extract this folder and push its contents to your GitHub repository. Keep the original private PEM outside the repository.
2. Deploy the Dockerfile on a Docker-capable HTTPS host. In its secret settings set SIGNING_KEY_PEM to the complete original private PEM including its real line breaks, or mount the secret file and set SIGNING_KEY_PATH to its path. Use the key that matches the public key compiled into AppleHomeLibrary.clz. Open the backend URL to use the complete form immediately.
3. To give installers a GitHub Pages URL, set docs/config.js to your actual HTTPS backend address including /api/license. Set FORM_ORIGIN on the backend to https://YOUR-USERNAME.github.io (origin only, no repository path or trailing slash). In GitHub Pages publish the docs folder of your branch. Only docs is the public webpage. Signing and PDF generation run at the backend.
4. Submit one test and paste the on-screen key into License_Key on the matching processor. The PDF wraps long keys visually; the Copy key button gives the single-line value.

## Run locally on Windows

Install Node.js 22+ and Python 3.11+. From the extracted folder in PowerShell:

    py -3 -m venv .venv
    .\.venv\Scripts\python.exe -m pip install PyMuPDF==1.26.6
    $env:PYTHON = (Resolve-Path .\.venv\Scripts\python.exe).Path
    $env:SIGNING_KEY_PATH = 'C:\Private\homekit-signing-key.pem'
    node .\server.mjs

Open http://localhost:3000. Never enter the signing PEM into the installer form.

PyMuPDF is third-party software offered under AGPL or commercial licensing. Review its terms for your deployment.
