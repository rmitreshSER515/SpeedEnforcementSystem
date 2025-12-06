# **Resilient CPS Speed Enforcement System**

This project implements a **simulated Cyber-Physical System (CPS)** for **intelligent speed enforcement** using:

* **V2X communication**
* **Camera + GPS sensing**
* **OCR-based license-plate extraction**
* **Violation detection**
* **Incident logging**
* **Report generation**
* **SMS notifications**
* **Tampering detection**
* **Anomaly detection**
* **Data analytics dashboard**

The entire system is implemented in **ReactJS**, using a modular architecture inspired by UML component design.

---

## **Features**

### Intelligent Violation Detection

* Detects speeding violations based on a configurable threshold
* Generates V2X violation signals
* Tracks signal delivery + acknowledgment

### Camera & GPS Pipeline

* Captures image frames
* Tracks vehicle location, timestamp
* Sends data to OCR

### OCR Processing

* Extracts license plate text
* Works together with VehicleInfo DB lookup

### Incident Logging

* Logs a complete violation record
* Registers owner details, speed, timestamp, V2X status

### Analytics Dashboard

Shows:

* Total incidents
* V2X signals sent/acknowledged
* Active violations
* Max concurrent violations

### Tampering Detection

Triggers alarm when:

* Camera sends **empty/invalid frames**
* Simulates real-world vandalism or disconnection

### Anomaly Detection

Triggers alarm when:

* **>10 violations occur within 60 seconds**
* Simulates systemic failure or unsafe road conditions

---

## **Vehicle Database**

Vehicle data is loaded from: /public/vehicle_data.csv

CSV Header Format: License Plate,Owner Name,Contact Number,Address,Vehicle Type,Registration Date,Insurance Expiry

---

## **How to Run the Project**

### **1. Move to the specific folder**

cd speed-enforcement-system

## **2. Install Dependencies**

npm install
npm install papaparse

## **3. Make sure your csv file is in public folder**

## **4. Now run the application**

npm run dev

Then open the localhost URL shown in the terminal section after running the application.



