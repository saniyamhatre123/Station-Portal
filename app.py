from flask import Flask, render_template, request, jsonify, send_from_directory
import os
import json
from datetime import datetime
from werkzeug.utils import secure_filename

app = Flask(__name__)

# Configuration for file uploads
app.config['UPLOAD_FOLDER'] = 'uploads'
app.config['MAX_CONTENT_LENGTH'] = 50 * 1024 * 1024  # Maximum file size: 50MB

# Ensure the upload directory exists
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

# Path for persistent history storage
HISTORY_FILE = 'history.json'

def load_history():
    if os.path.exists(HISTORY_FILE):
        with open(HISTORY_FILE, 'r') as f:
            return json.load(f)
    return []

def save_history(history):
    with open(HISTORY_FILE, 'w') as f:
        json.dump(history, f, indent=4)

# Mock database for station hierarchy (Category -> State -> City -> Station)
# This serves as the primary data source for the hierarchical dropdowns in the portal.
MOCK_DATA = {
    "Railway": {
        "Andhra Pradesh": {"Visakhapatnam": ["Visakhapatnam Junction"], "Vijayawada": ["Vijayawada Junction"], "Tirupati": ["Tirupati Main"]},
        "Assam": {"Guwahati": ["Guwahati Junction", "Kamakhya Junction"], "Dibrugarh": ["Dibrugarh Station"]},
        "Bihar": {"Patna": ["Patna Junction", "Rajendra Nagar Terminal"], "Gaya": ["Gaya Junction"]},
        "Gujarat": {"Ahmedabad": ["Kalupur Station", "Sabarmati Junction"], "Surat": ["Surat Central"], "Vadodara": ["Vadodara Junction"]},
        "Karnataka": {"Bangalore": ["KSR Bengaluru", "Yesvantpur Junction", "Bangalore Cantonment"], "Mysore": ["Mysore Junction"], "Hubli": ["SSS Hubballi Junction"]},
        "Maharashtra": {"Mumbai": ["CSMT", "Dadar", "Kurla", "Bandra Terminus"], "Pune": ["Pune Junction", "Shivajinagar"], "Nagpur": ["Nagpur Junction"]},
        "Punjab": {"Amritsar": ["Amritsar Junction"], "Ludhiana": ["Ludhiana Junction"], "Chandigarh": ["Chandigarh Junction"]},
        "Rajasthan": {"Jaipur": ["Jaipur Junction", "Gandhinagar Jaipur"], "Jodhpur": ["Jodhpur Junction"], "Ajmer": ["Ajmer Junction"]},
        "Tamil Nadu": {"Chennai": ["Chennai Central", "Egmore", "Tambaram"], "Coimbatore": ["Coimbatore Junction"], "Madurai": ["Madurai Junction"]},
        "Telangana": {"Hyderabad": ["Secunderabad Junction", "Hyderabad Deccan", "Kacheguda"]},
        "Uttar Pradesh": {"Lucknow": ["Lucknow Charbagh", "Lucknow Junction"], "Varanasi": ["Varanasi Junction", "Banaras"], "Kanpur": ["Kanpur Central"]},
        "West Bengal": {"Kolkata": ["Howrah Junction", "Sealdah", "Kolkata Station", "Shalimar"], "Siliguri": ["New Jalpaiguri Junction"]},
        "Delhi": {"New Delhi": ["NDLS", "Hazrat Nizamuddin", "Anand Vihar Terminal", "Old Delhi Station"]}
    },
    "Metro": {
        "Maharashtra": {"Mumbai": ["Ghatkopar", "Andheri", "Versova", "Gundavali", "Dahisar"], "Nagpur": ["Sitabuldi", "Zero Mile", "Airport South"], "Pune": ["PCMC", "Shivajinagar", "Vanaz"]},
        "Delhi": {"New Delhi": ["Rajiv Chowk", "Kashmere Gate", "Hauz Khas", "Chandni Chowk", "Dhaula Kuan"]},
        "Karnataka": {"Bangalore": ["MG Road", "Indiranagar", "Majestic", "Cubbon Park", "Whitefield"]},
        "West Bengal": {"Kolkata": ["Park Street", "Esplanade", "Dum Dum", "Salt Lake Sector V", "Howrah Maidan"]},
        "Telangana": {"Hyderabad": ["Ameerpet", "Hitech City", "Secunderabad East", "Miyapur"]},
        "Tamil Nadu": {"Chennai": ["Central", "Airport", "Thirumangalam", "Guindy"]},
        "Gujarat": {"Ahmedabad": ["Vastral Gam", "Apparel Park", "Motera Stadium"]},
        "Rajasthan": {"Jaipur": ["Mansarovar", "Chandpole", "Badi Chaupar"]}
    },
    "Bus": {
        "Maharashtra": {"Mumbai": ["Mumbai Central", "Parel", "Borivali", "Sion"], "Pune": ["Swargate", "Shivajinagar", "Wakad"]},
        "Karnataka": {"Bangalore": ["Majestic Bus Stand", "Shantinagar", "Satellite Bus Stand"], "Mysore": ["Mysore KSRTC Suburb"]},
        "Tamil Nadu": {"Chennai": ["Koyambedu (CMBT)", "Kilambakkam", "Madhavaram"]},
        "Delhi": {"New Delhi": ["ISBT Kashmiri Gate", "Anand Vihar", "Sarai Kale Khan", "Dhaula Kuan"]},
        "Kerala": {"Kochi": ["Vyttila Mobility Hub"], "Trivandrum": ["Thampanoor Bus Station"]},
        "Gujarat": {"Ahmedabad": ["Gita Mandir", "Ranip Bus Terminal"]}
    },
    "Airport": {
        "Maharashtra": {"Mumbai": ["CSMIA T2", "CSMIA T1"], "Pune": ["Pune Airport"], "Nagpur": ["Dr. Babasaheb Ambedkar Int'l"]},
        "Delhi": {"New Delhi": ["IGI T3", "IGI T2", "IGI T1"]},
        "Karnataka": {"Bangalore": ["Kempegowda Int'l T2", "Kempegowda Int'l T1"]},
        "Tamil Nadu": {"Chennai": ["Chennai Int'l", "Kamraj Domestic"]},
        "Telangana": {"Hyderabad": ["Rajiv Gandhi Int'l"]},
        "Kerala": {"Kochi": ["Cochin Int'l"], "Trivandrum": ["Trivandrum Int'l"]},
        "Gujarat": {"Ahmedabad": ["Sardar Vallabhbhai Patel Int'l"]},
        "West Bengal": {"Kolkata": ["Netaji Subhash Chandra Bose Int'l"]}
    },
    "Weather Station": {
        "Maharashtra": {"Mumbai": ["Colaba Observatory", "Santacruz Observatory", "Borivali AWS"], "Pune": ["Lohegaon Station", "Pashan AWS", "Shivajinagar Observatory"]},
        "Delhi": {"New Delhi": ["Safdarjung Station", "Palam Observatory", "Lodhi Road Station", "Ridge AWS"]},
        "Karnataka": {"Bangalore": ["HAL Airport Station", "GKVK AWS", "Bangalore City Observatory"]},
        "Tamil Nadu": {"Chennai": ["Nungambakkam Station", "Meenambakkam Station"]},
        "Rajasthan": {"Jaipur": ["Sanganer Airport Observatory"]},
        "Himachal Pradesh": {"Shimla": ["Shimla Observatory", "Kufri AWS"]}
    },
    "EV Charging Station": {
        "Maharashtra": {"Mumbai": ["Tata Power Charging - Worli", "Magenta ChargeGrid - BKC", "Jio-bp Pulse - Malad"], "Pune": ["Kothrud EV Hub", "Hinjewadi Phase 1", "Viman Nagar Point"]},
        "Delhi": {"New Delhi": ["Connaught Place EV Hub", "Dwarka Sector 10 Hub", "Nehru Place Charging"]},
        "Karnataka": {"Bangalore": ["Electronic City EV Point", "Indiranagar Charging Station", "Koramangala Hub"]},
        "Telangana": {"Hyderabad": ["Gachibowli EV Station", "Banjara Hills Point", "Cyber Towers EV"]},
        "Tamil Nadu": {"Chennai": ["OMR EV Plaza", "T-Nagar Charging Station"]}
    },
    "Gas Station": {
        "Maharashtra": {"Mumbai": ["HP Auto - Bandra", "BPCL - Dadar", "Shell - Kurla", "IOCL - Andheri"], "Pune": ["IOCL - Shivaji Nagar", "HP - Baner", "Shell - Hinjewadi"]},
        "Delhi": {"New Delhi": ["Reliance Petroleum - RK Puram", "IOCL - AIIMS", "HP - Connaught Place"]},
        "Karnataka": {"Bangalore": ["Shell - MG Road", "BPCL - Koramangala", "HP - Jayanagar"]},
        "Uttar Pradesh": {"Lucknow": ["HP - Gomti Nagar", "IOCL - Hazratganj"]},
        "Rajasthan": {"Jaipur": ["BPCL - Vaishali Nagar", "IOCL - Tonk Road"]}
    }
}

@app.route('/')
def index():
    """Render the main application page."""
    return render_template('index.html')

@app.route('/api/data')
def get_data():
    """API endpoint to retrieve the station hierarchy data."""
    return jsonify(MOCK_DATA)

@app.route('/upload', methods=['POST'])
def upload_files():
    """Handle multi-file uploads and store them in the configured directory."""
    try:
        if 'files' not in request.files:
            return jsonify({"status": "error", "message": "No files part"}), 400
        
        files = request.files.getlist('files')
        uploaded_info = []
        
        for file in files:
            if file and file.filename != '':
                # Secure the filename to prevent path traversal attacks
                filename = secure_filename(file.filename)
                filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
                
                # Save the file to the server
                file.save(filepath)
                
                # Calculate size for the frontend display
                size_kb = os.path.getsize(filepath) / 1024
                
                uploaded_info.append({
                    "filename": filename,
                    "size_kb": round(size_kb, 2)
                })
                
        return jsonify({
            "status": "success",
            "files": uploaded_info
        })
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route('/download/<filename>', methods=['GET'])
def download_file(filename):
    """Securely serve files for download."""
    return send_from_directory(app.config['UPLOAD_FOLDER'], secure_filename(filename), as_attachment=True)

@app.route('/delete/<filename>', methods=['DELETE'])
def delete_file(filename):
    """Delete a specific file from the server."""
    try:
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], secure_filename(filename))
        if os.path.exists(filepath):
            os.remove(filepath)
            return jsonify({"status": "success", "message": f"Deleted {filename}"})
        else:
            return jsonify({"status": "error", "message": "File not found"}), 404
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route('/process', methods=['POST'])
def process():
    """
    Process the analysis parameters.
    In this research portal, this endpoint simulates the geospatial analysis
    and returns a summary of the selected parameters.
    """
    try:
        data = request.json
        station_type = data.get('stationType')
        state = data.get('state')
        city = data.get('city')
        station_name = data.get('stationName')
        date_input = data.get('dateInput')
        uploaded_files = data.get('uploadedFiles', [])

        file_details = f"{len(uploaded_files)} files processed: " + ", ".join(uploaded_files) if uploaded_files else "No files attached."

        results = {
            "Station Type": station_type,
            "State": state,
            "City": city,
            "Station Name": station_name,
            "Date": date_input,
            "File Info": file_details
        }

        # Create a unique ID for the history record
        import uuid
        record_id = str(uuid.uuid4())
        
        history_record = {
            "id": record_id,
            "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "data": results,
            "files": uploaded_files
        }
        
        history = load_history()
        history.insert(0, history_record) # Add to start
        save_history(history)

        return jsonify({
            "status": "success",
            "message": "Data processed successfully.",
            "data": results,
            "record_id": record_id
        })
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route('/api/history', methods=['GET'])
def get_history():
    """Returns the full list of saved analysis records."""
    return jsonify(load_history())

@app.route('/api/history/<record_id>', methods=['DELETE'])
def delete_history(record_id):
    """Deletes a specific record from the history."""
    history = load_history()
    new_history = [r for r in history if r['id'] != record_id]
    save_history(new_history)
    return jsonify({"status": "success"})

if __name__ == '__main__':
    # Run the Flask application in debug mode for development
    app.run(debug=True, port=5000)
