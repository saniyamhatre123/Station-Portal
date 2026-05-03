# Station Portal

The Station Portal is a web-based application that enables users to upload dataset files (CSV/TXT), select hierarchical station parameters, and perform basic analysis. It also maintains a history of all operations.

Built using Flask (Python) for the backend and HTML, CSS, JavaScript for the frontend.
---

##  Key Features

### Robust Data Management
- **Multi-File Uploads**: Effortlessly upload multiple datasets simultaneously with drag-and-drop support.
- **Instant Search**: Locate specific files within your upload repository using a real-time filtering system.
- **Lifecycle Control**: Securely download or delete files directly from the portal interface.

### Precision Analysis
- **Hierarchical Selection**: Navigate through a structured flow: **Category → State → City → Station Name**.
- **Dynamic Dependency**: Input fields intelligently unlock based on your selection, ensuring data integrity.
- **Smart Keyboard Shortcuts**: High-speed data entry with automatic focus transitions (just press **Enter** to jump to the next field).

### Persistent History System
- **Automatic Logging**: Every analysis is timestamped and saved to a persistent database.
- **Detailed Summaries**: Review your previous parameters and associated files at any time.
- **Record Management**: Keep your workspace clean by deleting old or redundant history records.

---

##  Technology Stack

| Component | Technology |
| :--- | :--- |
| **Backend** | Python 3.x, Flask |
| **Frontend** | HTML5, JavaScript (ES6+) |
| **Styling** | Vanilla CSS (Glassmorphism Design) |
| **Storage** | Local Filesystem (`uploads/`), JSON Persistence (`history.json`) |

---

##  Quick Start Guide

### 1. Prerequisites
Ensure you have **Python** installed on your system.

### 2. Installation
Clone the repository and install the required dependencies:
```bash
pip install -r requirements.txt
```
*(Alternatively: `pip install flask werkzeug`)*

### 3. Launch the Portal
Run the Flask application:
```bash
python app.py
```

### 4. Access the Interface
Open your web browser and navigate to:
**[http://127.0.0.1:5000](http://127.0.0.1:5000)**

---

##  Operational Workflow

### Step 1: Data Ingestion
1. Drag and drop your files into the **Manage Files** section.
2. Files are stored in the `/uploads` directory for persistence.
3. Use the search bar to verify your files are ready for analysis.

### Step 2: Parameter Selection
1. **Station Type**: Select the transportation or service category.
2. **Region**: Choose the **State** to unlock subsequent location details.
3. **Refinement**: Select the specific **City** and **Station**.
4. **Temporal Context**: Pick a target date using the integrated calendar.

### Step 3: Analysis & Review
1. Click **Execute Analysis** to process your selection.
2. View the immediate results in the dynamic summary panel.
3. Scroll down to the **Analysis History** to review or manage past records.

---

## Project Architecture

- **`app.py`**: The core logic engine handling routing, file operations, and history persistence.
- **`static/`**: Contains the visual assets, styling (`style.css`), and interactive logic (`script.js`).
- **`templates/`**: Holds the semantic HTML structure (`index.html`).
- **`uploads/`**: Secure storage for all user-managed data files.
- **`history.json`**: The persistent storage for analysis metadata.

---

##  Pro Tips
- **Hierarchy Matters**: You must select a **State** before the City and Station fields become active.
- **Privacy**: Deleting a record from the history panel permanently removes it from `history.json`.
- **Keyboard Friendly**: Use the `Enter` key to move quickly through the selection wizard.

---

