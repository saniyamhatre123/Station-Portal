/**
 * GIS Station Portal - Frontend Logic
 * This script handles multi-file uploads, wizard navigation, hierarchical dropdowns,
 * and form submission for the GIS research portal.
 */

document.addEventListener('DOMContentLoaded', () => {
    // --- STATE MANAGEMENT ---
    let mockData = {}; // Stores the station hierarchy from the API
    let uploadedFilesArray = []; // Tracks uploaded file metadata
    let fileSearchQuery = ''; // Current search filter for uploaded files

    // --- DOM ELEMENT SELECTIONS ---
    const stationTypeInput = document.getElementById('stationType');
    const stateInput = document.getElementById('state');
    const cityInput = document.getElementById('city');
    const stationNameInput = document.getElementById('stationName');
    const fileInput = document.getElementById('fileInput');
    const uploadedFilesList = document.getElementById('uploadedFilesList');
    const uploadLoader = document.getElementById('uploadLoader');
    const fileSearchInput = document.getElementById('fileSearch');
    const historyPanel = document.getElementById('historyPanel');

    const form = document.getElementById('stationForm');
    const btnLoader = document.getElementById('btnLoader');
    const btnSpan = form.querySelector('.btn-text');
    
    const formPanel = document.querySelector('.form-panel');
    const resultsPanel = document.getElementById('resultsPanel');
    const resultsBody = document.getElementById('resultsBody');
    const resetBtn = document.getElementById('resetBtn');
    const wizardHeader = document.querySelector('.wizard-header');
    const wizardError = document.getElementById('wizardError');

    // Wizard navigation elements
    const steps = document.querySelectorAll('.wizard-step');
    const nextBtns = document.querySelectorAll('.next-btn');
    const backBtns = document.querySelectorAll('.back-btn');
    const indicators = [
        document.getElementById('indicator-1'),
        document.getElementById('indicator-2')
    ];
    const lines = document.querySelectorAll('.progress-line');

    /**
     * Updates the wizard UI to show the specified step.
     * @param {number} targetStep - The step index to show.
     */
    function updateWizard(targetStep) {
        wizardError.style.display = 'none';
        steps.forEach(step => step.classList.remove('active'));
        document.getElementById(`step-${targetStep}`).classList.add('active');

        // Update progress indicators
        indicators.forEach((indicator, index) => {
            const stepNum = index + 1;
            if (stepNum < targetStep) {
                indicator.classList.add('completed');
                indicator.classList.remove('active');
            } else if (stepNum === parseInt(targetStep)) {
                indicator.classList.add('active');
                indicator.classList.remove('completed');
            } else {
                indicator.classList.remove('active', 'completed');
            }
        });

        // Update progress lines
        lines.forEach((line, index) => {
            if (index + 1 < targetStep) {
                line.classList.add('completed');
            } else {
                line.classList.remove('completed');
            }
        });
    }

    /**
     * Validates inputs for the specified wizard step.
     * @param {string} stepId - The ID suffix of the step to validate.
     * @returns {boolean} - Whether the step is valid.
     */
    function validateStep(stepId) {
        const stepContainer = document.getElementById(`step-${stepId}`);
        const requiredInputs = stepContainer.querySelectorAll('[required]');
        let isValid = true;
        
        requiredInputs.forEach(input => {
            if (!input.disabled && !input.value.trim()) {
                isValid = false;
                input.style.borderColor = '#ef4444';
            } else {
                input.style.borderColor = 'var(--input-border)';
            }
        });

        // Specific validation for file uploads in Step 1
        if (stepId === '1') {
            if (uploadedFilesArray.length === 0) {
                isValid = false;
                const dropzone = document.getElementById('dropzoneArea');
                if(dropzone) dropzone.style.borderColor = '#ef4444';
            } else {
                const dropzone = document.getElementById('dropzoneArea');
                if(dropzone) dropzone.style.borderColor = '#93c5fd';
            }
        }
        
        wizardError.style.display = isValid ? 'none' : 'flex';
        
        // Ensure at least Region Station (State) is filled in Step 2
        if (stepId === '2') {
            const stateValue = stateInput.value.trim();
            if (!stateValue) {
                isValid = false;
                stateInput.style.borderColor = '#ef4444';
                wizardError.style.display = 'flex';
            }
        }

        return isValid;
    }

    // Attach navigation event listeners
    nextBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const currentStep = document.querySelector('.wizard-step.active').id.replace('step-', '');
            if (validateStep(currentStep)) {
                updateWizard(btn.getAttribute('data-next'));
            }
        });
    });

    backBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            wizardError.style.display = 'none';
            updateWizard(btn.getAttribute('data-back'));
        });
    });

    // --- MULTI-FILE UPLOAD SYSTEM ---
    const dropzoneArea = document.getElementById('dropzoneArea');
    const btnSelectFile = document.getElementById('btnSelectFile');
    const metricTotalFiles = document.getElementById('metricTotalFiles');
    const metricStorage = document.getElementById('metricStorage');

    if(btnSelectFile && dropzoneArea) {
        btnSelectFile.addEventListener('click', () => fileInput.click());
        dropzoneArea.addEventListener('click', (e) => {
            if(e.target !== btnSelectFile) fileInput.click();
        });

        // Drag-and-Drop events
        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
            dropzoneArea.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
            }, false);
        });

        ['dragenter', 'dragover'].forEach(eventName => {
            dropzoneArea.addEventListener(eventName, () => dropzoneArea.classList.add('dragover'), false);
        });

        ['dragleave', 'drop'].forEach(eventName => {
            dropzoneArea.addEventListener(eventName, () => dropzoneArea.classList.remove('dragover'), false);
        });

        dropzoneArea.addEventListener('drop', (e) => handleFiles(e.dataTransfer.files));
    }

    fileInput.addEventListener('change', () => handleFiles(fileInput.files));

    /**
     * Handles file uploads via Fetch API.
     * @param {FileList} files - The list of files to upload.
     */
    function handleFiles(files) {
        if (files.length === 0) return;
        
        const fd = new FormData();
        for (let i = 0; i < files.length; i++) {
            fd.append('files', files[i]);
        }

        uploadLoader.style.display = 'flex';
        
        fetch('/upload', {
            method: 'POST',
            body: fd
        })
        .then(response => response.json())
        .then(data => {
            if (data.status === 'success') {
                const now = new Date();
                const uploadDate = now.toLocaleDateString() + ', ' + now.toLocaleTimeString();
                data.files.forEach(f => { f.uploadDate = uploadDate; });
                
                uploadedFilesArray = uploadedFilesArray.concat(data.files);
                renderFileList();
                if(dropzoneArea) dropzoneArea.style.borderColor = '#93c5fd'; 
            } else {
                alert('Upload failed: ' + data.message);
            }
        })
        .catch(err => alert('Upload error: ' + err))
        .finally(() => {
            uploadLoader.style.display = 'none';
            fileInput.value = ''; 
        });
    }

    /**
     * Renders the uploaded files table with search filtering.
     */
    function renderFileList() {
        uploadedFilesList.innerHTML = '';
        
        const filteredFiles = uploadedFilesArray.filter(file => 
            file.filename.toLowerCase().includes(fileSearchQuery.toLowerCase())
        );

        if (metricTotalFiles) metricTotalFiles.textContent = uploadedFilesArray.length;
        
        let totalKb = 0;
        uploadedFilesArray.forEach(f => totalKb += f.size_kb);

        filteredFiles.forEach((fileObj) => {
            const tr = document.createElement('tr');
            const displaySize = fileObj.size_kb < 1024 ? 
                              fileObj.size_kb.toFixed(2) + ' KB' : 
                              (fileObj.size_kb / 1024).toFixed(2) + ' MB';
            const uploadDate = fileObj.uploadDate || new Date().toLocaleString();
            
            tr.innerHTML = `
                <td>${fileObj.filename}</td>
                <td>${displaySize}</td>
                <td>${uploadDate}</td>
                <td class="table-actions">
                    <a href="/download/${fileObj.filename}" class="btn-table-action download" title="Download" download>
                        Download
                    </a>
                    <button type="button" class="btn-table-action delete" title="Delete" data-filename="${fileObj.filename}">
                        Delete
                    </button>
                </td>
            `;
            uploadedFilesList.appendChild(tr);
        });

        if (metricStorage) {
            metricStorage.textContent = totalKb < 1024 ? 
                                        totalKb.toFixed(2) + ' KB' : 
                                        (totalKb / 1024).toFixed(2) + ' MB';
        }

        // Attach event listeners to newly created delete buttons
        document.querySelectorAll('.btn-table-action.delete').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const filename = e.currentTarget.getAttribute('data-filename');
                deleteFile(filename);
            });
        });
    }

    // Attach search input listener
    if(fileSearchInput) {
        fileSearchInput.addEventListener('input', (e) => {
            fileSearchQuery = e.target.value;
            renderFileList();
        });
    }

    /**
     * Deletes a file from the server and updates the local state.
     * @param {string} filename - The name of the file to delete.
     */
    function deleteFile(filename) {
        if (!confirm(`Are you sure you want to delete ${filename}?`)) return;

        fetch(`/delete/${filename}`, {
            method: 'DELETE'
        })
        .then(response => response.json())
        .then(data => {
            if (data.status === 'success') {
                uploadedFilesArray = uploadedFilesArray.filter(f => f.filename !== filename);
                renderFileList();
            } else {
                alert('Delete failed: ' + data.message);
            }
        })
        .catch(err => alert('Delete error: ' + err));
    }

    // --- CUSTOM DROPDOWN ENGINE ---
    /**
     * Enhances a standard input with search-and-select dropdown functionality.
     * @param {HTMLElement} input - The input element to enhance.
     * @param {Function|Array} optionsSource - A function or array providing the dropdown options.
     */
    function setupCustomDropdown(input, optionsSource) {
        const wrapper = input.parentElement;
        const menu = document.createElement('div');
        menu.className = 'custom-dropdown-menu';
        wrapper.appendChild(menu);

        function showMenu() {
            if (input.disabled) return;
            const options = typeof optionsSource === 'function' ? optionsSource() : optionsSource;
            const filter = input.value.toLowerCase();
            const filteredOptions = options.filter(opt => opt.toLowerCase().includes(filter));

            if (filteredOptions.length > 0) {
                menu.innerHTML = filteredOptions.map(opt => `
                    <div class="dropdown-item" data-value="${opt}">${opt}</div>
                `).join('');
                menu.classList.add('show');
                wrapper.classList.add('active');
            } else {
                hideMenu();
            }
        }

        function hideMenu() {
            menu.classList.remove('show');
            wrapper.classList.remove('active');
        }

        /**
         * Formats the input value to Title Case for professional consistency.
         */
        function formatInput() {
            const val = input.value.trim();
            if (val) {
                input.value = val.split(' ')
                    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
                    .join(' ');
            }
        }

        input.addEventListener('focus', showMenu);
        input.addEventListener('input', showMenu);
        
        // Handle Enter key for manual input confirmation and field progression
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault(); 
                
                const val = input.value.trim().toLowerCase();
                const options = typeof optionsSource === 'function' ? optionsSource() : optionsSource;
                const match = options.find(opt => opt.toLowerCase() === val);
                
                if (match) {
                    input.value = match;
                    formatInput();
                    input.dispatchEvent(new Event('input'));
                    
                    // Automatically focus the next available input
                    setTimeout(() => {
                        const allInputs = Array.from(form.querySelectorAll('input:not([type="hidden"])'));
                        const currentIndex = allInputs.indexOf(input);
                        if (currentIndex > -1 && currentIndex < allInputs.length - 1) {
                            const nextInput = allInputs[currentIndex + 1];
                            if (!nextInput.disabled) nextInput.focus();
                        }
                    }, 10);
                }
                hideMenu();
            }
        });

        input.addEventListener('blur', () => {
            setTimeout(hideMenu, 250); 
            formatInput();
        });

        // Use mousedown to ensure selection occurs before blur
        menu.addEventListener('mousedown', (e) => {
            const item = e.target.closest('.dropdown-item');
            if (item) {
                e.preventDefault(); 
                input.value = item.getAttribute('data-value');
                hideMenu();
                formatInput();
                input.dispatchEvent(new Event('input'));
            }
        });

        document.addEventListener('click', (e) => {
            if (!wrapper.contains(e.target)) hideMenu();
        });
    }

    // --- HIERARCHY DATA INITIALIZATION ---
    
    // Initialize Flatpickr for the calendar input
    flatpickr("#dateInput", {
        dateFormat: "d-m-Y",
        allowInput: true,
        altInput: true,
        altFormat: "F j, Y",
        animate: true,
        static: false,
        onReady: function(selectedDates, dateStr, instance) {
             instance.calendarContainer.classList.add("massive-calendar");
        }
    });

    // Load initial hierarchy data from the server
    fetch('/api/data')
        .then(response => response.json())
        .then(data => {
            mockData = data;
            
            // Setup chained dropdown dependencies
            setupCustomDropdown(stationTypeInput, () => Object.keys(mockData));
            setupCustomDropdown(stateInput, () => {
                const type = stationTypeInput.value;
                return mockData[type] ? Object.keys(mockData[type]) : [];
            });
            setupCustomDropdown(cityInput, () => {
                const type = stationTypeInput.value;
                const state = stateInput.value;
                return (mockData[type] && mockData[type][state]) ? Object.keys(mockData[type][state]) : [];
            });
            setupCustomDropdown(stationNameInput, () => {
                const type = stationTypeInput.value;
                const state = stateInput.value;
                const city = cityInput.value;
                return (mockData[type] && mockData[type][state] && mockData[type][state][city]) ? mockData[type][state][city] : [];
            });

            stationTypeInput.disabled = false;
        })
        .catch(error => console.error('Data Load Error:', error));

    // Listeners for hierarchical state management
    stationTypeInput.addEventListener('input', () => {
        const type = stationTypeInput.value;
        stateInput.value = cityInput.value = stationNameInput.value = '';
        stateInput.disabled = !mockData[type];
        cityInput.disabled = stationNameInput.disabled = true;
    });

    stateInput.addEventListener('input', () => {
        const type = stationTypeInput.value;
        const state = stateInput.value;
        cityInput.value = stationNameInput.value = '';
        cityInput.disabled = !(mockData[type] && mockData[type][state]);
        stationNameInput.disabled = true;
    });

    cityInput.addEventListener('input', () => {
        const type = stationTypeInput.value;
        const state = stateInput.value;
        const city = cityInput.value;
        stationNameInput.value = '';
        stationNameInput.disabled = !(mockData[type] && mockData[type][state] && mockData[type][state][city]);
    });

    // --- FORM SUBMISSION ---
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        // Ensure Step 2 validation (specifically Region Station) passes before submission
        if (!validateStep('2')) {
            return;
        }
        
        btnLoader.style.display = 'block';
        btnSpan.style.display = 'none';

        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());
        data.uploadedFiles = uploadedFilesArray.map(f => f.filename);

        fetch('/process', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        })
        .then(response => response.json())
        .then(data => {
            if (data.status === 'success') {
                const iconMap = {
                    "Station Type": "fa-train-tram",
                    "State": "fa-map",
                    "City": "fa-city",
                    "Station Name": "fa-location-dot",
                    "Date": "fa-calendar-day"
                };

                let gridHTML = '<div class="data-summary-grid">';
                for (const [key, value] of Object.entries(data.data)) {
                    if (key === "File Info") continue;
                    const icon = iconMap[key] || "fa-circle-info";
                    gridHTML += `
                        <div class="data-card">
                            <div class="card-header">
                                <i class="fa-solid ${icon}"></i>
                                <div class="label">${key}</div>
                            </div>
                            <div class="value">${value}</div>
                        </div>`;
                }

                if (data.data["File Info"]) {
                    const fileText = data.data["File Info"];
                    const count = fileText.split(':')[0].trim();
                    const files = fileText.includes(':') ? fileText.split(':')[1].trim().split(',') : [];
                    
                    gridHTML += `
                        <div class="data-card file-info-card">
                            <div class="card-header"><i class="fa-solid fa-file-shield"></i><div class="label">Processed Datasets</div></div>
                            <div class="value" style="font-size: 1rem; color: var(--text-muted);">${count}</div>
                            <div class="file-badge-container">${files.map(f => `<div class="file-badge"><i class="fa-solid fa-file-csv"></i>${f.trim()}</div>`).join('')}</div>
                        </div>`;
                }
                
                gridHTML += '</div>';
                resultsBody.innerHTML = gridHTML;
                formPanel.style.display = wizardHeader.style.display = 'none';
                resultsPanel.style.display = 'block';
                if(historyPanel) historyPanel.style.display = 'block';
            } else {
                alert('Execution Error: ' + data.message);
            }
        })
        .catch(error => alert('Network Error: ' + error))
        .finally(() => {
            btnLoader.style.display = 'none';
            btnSpan.style.display = 'block';
        });
    });

    // Reset workflow
    resetBtn.addEventListener('click', () => {
        form.reset();
        stateInput.disabled = cityInput.disabled = stationNameInput.disabled = true;
        uploadedFilesArray = [];
        renderFileList();
        updateWizard(1);
        resultsPanel.style.display = 'none';
        if(historyPanel) historyPanel.style.display = 'none';
        wizardHeader.style.display = 'flex';
        formPanel.style.display = 'block';
    });

    /**
     * Fetches and renders the processing history.
     */
    function loadHistory() {
        fetch('/api/history')
            .then(res => res.json())
            .then(history => {
                const historyList = document.getElementById('historyList');
                if (!historyList) return;

                if (history.length === 0) {
                    historyList.innerHTML = '<div class="empty-history">No history records found.</div>';
                    return;
                }

                historyList.innerHTML = history.map(record => `
                    <div class="history-item" id="history-${record.id}">
                        <div class="history-item-header">
                            <span class="history-item-date"><i class="fa-solid fa-calendar-check"></i> ${record.timestamp}</span>
                            <button class="btn-delete-history" onclick="deleteHistoryRecord('${record.id}')">
                                <i class="fa-solid fa-trash-can"></i> Delete
                            </button>
                        </div>
                        <div class="history-item-details">
                            <div class="history-detail-bit"><span class="label">Type</span><span class="value">${record.data['Station Type']}</span></div>
                            <div class="history-detail-bit"><span class="label">State</span><span class="value">${record.data['State']}</span></div>
                            <div class="history-detail-bit"><span class="label">City</span><span class="value">${record.data['City']}</span></div>
                            <div class="history-detail-bit"><span class="label">Station</span><span class="value">${record.data['Station Name']}</span></div>
                            <div class="history-detail-bit"><span class="label">Files</span><span class="value">${record.files.length} Files</span></div>
                        </div>
                    </div>
                `).join('');
            });
    }

    /**
     * Deletes a record from the history.
     * @param {string} id - Record ID to delete.
     */
    window.deleteHistoryRecord = function(id) {
        if (!confirm('Delete this history record?')) return;
        
        fetch(`/api/history/${id}`, { method: 'DELETE' })
            .then(res => res.json())
            .then(data => {
                if (data.status === 'success') {
                    loadHistory();
                }
            });
    };

    // Initial load
    loadHistory();

    // Refresh history after submission
    form.addEventListener('submit', () => {
        // We wait a bit for the backend to save
        setTimeout(loadHistory, 1000);
    });
});
