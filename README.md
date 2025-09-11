# BOM Edit Prototype

This is a self-contained prototype for the Model Edit modal with a Bill of Materials (BOM) maintenance section.

Includes:
- Model search stub and Edit action
- Model Edit modal with BOM section
- Grid for parts with search and sort
- CSV template download and upload with validation against a mocked Parts Master
- Handling of missing parts with an option to add them to Parts Master
- Enforcement toggles per model:
  - Block claims if part not in BOM
  - Flag claim activity if part not in BOM

Run locally by opening `public/index.html` in a browser.
