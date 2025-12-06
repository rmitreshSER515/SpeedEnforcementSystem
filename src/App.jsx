import React, { useState, useRef, useEffect } from 'react';
import { Radio, AlertTriangle, Database, Activity, CheckCircle, Upload, FileText, X, Download, Wifi, Car, Clock, Users, Bell, User, MapPin, Phone, Calendar, FileWarning } from 'lucide-react';
import * as Papa from 'papaparse';

class Location {
  constructor(lat, lon) {
    this.lat = lat;
    this.lon = lon;
  }
}

class VehicleRecord {
  constructor(licenseNo, ownerName, contactNumber, address, vehicleType = 'Sedan', registrationDate = new Date(), insuranceExpiry = new Date()) {
    this.licenseNo = licenseNo;
    this.ownerName = ownerName;
    this.contactNumber = contactNumber;
    this.address = address;
    this.vehicleType = vehicleType;
    this.registrationDate = new Date(registrationDate);
    this.insuranceExpiry = new Date(insuranceExpiry);
    this.onboardUnitId = `V2X-${licenseNo}`;
    this.lastSignalReceived = null;
    this.signalAcknowledged = false;
  }
}

class IncidentRecord {
  constructor(incNo, status, dname, dcontact, dlocation, dtimestamp, licenseNo, speed) {
    this.incNo = incNo;
    this.status = status;
    this.dname = dname;
    this.dcontact = dcontact;
    this.dlocation = dlocation;
    this.dtimestamp = dtimestamp;
    this.licenseNo = licenseNo;
    this.speed = speed;
    this.meta = {
      signalSent: false,
      signalAcknowledged: false,
      signalTimestamp: null,
      concurrentViolations: 0
    };
  }
}

class AnalyticsResult {
  constructor() {
    this.totalIncidents = 0;
    this.resolved = 0;
    this.unresolved = 0;
    this.locationFrequency = new Map();
    this.timeFrequency = new Map();
    this.signalsSent = 0;
    this.signalsAcknowledged = 0;
    this.concurrentEvents = 0;
  }
}

class ViolationDatabase {
  constructor() {
    this.storeId = "DB-001";
    this.connectionString = "memory://violations";
    this.incidentsTable = "incidents";
    this.incidents = [];
  }

  insertIncident(inc) {
    this.incidents.push(inc);
    return inc.incNo;
  }

  queryIncidents(criteria) {
    return this.incidents.filter(inc => {
      if (criteria.status && inc.status !== criteria.status) return false;
      return true;
    });
  }

  deleteIncident(incNo) {
    const index = this.incidents.findIndex(inc => inc.incNo === incNo);
    if (index !== -1) {
      this.incidents.splice(index, 1);
      return true;
    }
    return false;
  }

  updateIncident(inc) {
    const index = this.incidents.findIndex(i => i.incNo === inc.incNo);
    if (index !== -1) {
      this.incidents[index] = inc;
      return true;
    }
    return false;
  }

  getAll() {
    return [...this.incidents];
  }
}

class TamperingDetectionComponent {
  constructor() {
    this.componentId = "TD-001";
    this.lastImageReceived = null;
    this.alarmRaised = false;
    this.listeners = [];
  }

  onImageEvent(imageEvent) {
    this.lastImageReceived = imageEvent.image;
    if (!imageEvent.image || imageEvent.image.length === 0) {
      this.raiseAlarm();
    } else {
      this.resetAlarm();
      this.listeners.forEach(listener => listener.onImageEvent(imageEvent));
    }
  }

  raiseAlarm() {
    this.alarmRaised = true;
  }

  resetAlarm() {
    this.alarmRaised = false;
  }

  isAlarmRaised() {
    return this.alarmRaised;
  }

  registerListener(listener) {
    this.listeners.push(listener);
  }
}

class AnomalyDetectionComponent {
  constructor() {
    this.componentId = "AD-001";
    this.lastTimes = [];
    this.windowMillis = 60000;
    this.counterLimit = 10;
    this.alarmRaised = false;
    this.listeners = [];
    this.violationCounter = 0;
  }

  onEvent(timestamp) {
    this.lastTimes.push(timestamp);
    const cutoff = new Date(timestamp.getTime() - this.windowMillis);
    this.lastTimes = this.lastTimes.filter(t => t > cutoff);
    
    if (this.checkAnomaly()) {
      this.raiseAlarm();
    }
  }

  checkAnomaly() {
    return this.lastTimes.length > this.counterLimit;
  }

  raiseAlarm() {
    this.alarmRaised = true;
  }

  reset() {
    this.lastTimes = [];
    this.alarmRaised = false;
    this.violationCounter = 0; // reset counter
  }

  registerListener(listener) {
    this.listeners.push(listener);
  }

  // Method to trigger anomaly on every 2nd violation
  triggerAnomalyTest() {
    this.violationCounter++;
    if (this.violationCounter % 2 === 0) {
      // We have added multiple rapid events to trigger anomaly detection
      for (let i = 0; i < 15; i++) {
        this.onEvent(new Date());
      }
      return true;
    }
    return false;
  }
}

class ImageToTextComponent {
  constructor() {
    this.componentId = "OCR-001";
    this.ocrEngine = "Tesseract";
    this.lastImage = null;
    this.lastLicenseNo = "";
    this.ocrTimeoutMillis = 5000;
    this.listeners = [];
  }

  onImageEvent(imageEvent) {
    this.lastImage = imageEvent.image;
    // Use the license plate from the event
    this.lastLicenseNo = imageEvent.licensePlate;
    
    if (this.validateLicenseFormat(this.lastLicenseNo)) {
      const event = { 
        licenseNo: this.lastLicenseNo, 
        location: imageEvent.location,
        timestamp: imageEvent.timestamp,
        speed: imageEvent.speed
      };
      this.listeners.forEach(listener => listener.onLicenseEvent(event));
    }
  }

  processImage(image) {
    const plates = ['ABC123', 'XYZ789', 'DEF456', 'GHI012', 'JKL345', 'MNO678'];
    return plates[Math.floor(Math.random() * plates.length)];
  }

  validateLicenseFormat(lic) {
    return lic && lic.length >= 6;
  }

  registerListener(listener) {
    this.listeners.push(listener);
  }
}

class ReportGenerationComponent {
  constructor() {
    this.componentId = "RG-001";
    this.template = "Violation Report - License: {license}, Speed: {speed} mph";
    this.hostBaseUrl = "https://enforcement.gov/reports/";
    this.lastGeneratedFiles = new Map();
    this.listeners = [];
  }

  generateReport(inc) {
    const content = this.template
      .replace('{license}', inc.licenseNo)
      .replace('{speed}', inc.speed);
    return { content, incNo: inc.incNo };
  }

  genNewURL(inc) {
    return `${this.hostBaseUrl}${inc.incNo}`;
  }

  host(url, file) {
    this.lastGeneratedFiles.set(file.incNo, url);
    return true;
  }

  onIncidentLogged(inc) {
    const file = this.generateReport(inc);
    const url = this.genNewURL(inc);
    this.host(url, file);
    
    const event = { url, incident: inc };
    this.listeners.forEach(listener => listener.onReportGenerated(event));
  }

  setTemplate(t) {
    this.template = t;
  }

  registerListener(listener) {
    this.listeners.push(listener);
  }
}

class MessagingComponent {
  constructor() {
    this.componentId = "MSG-001";
    this.smsTemplate = "Traffic Violation Alert: {name}, you have a speeding violation. View details: {url}";
    this.lastMessageStatus = new Map();
    this.listeners = [];
  }

  sendMessage(name, url, contact) {
    const message = this.updateMessage(this.smsTemplate, name, url);
    return this.sendSms(message, contact);
  }

  updateMessage(template, name, url) {
    return template
      .replace('{name}', name)
      .replace('{url}', url);
  }

  sendSms(msg, contact) {
    const status = { sent: true, timestamp: new Date(), contact };
    this.lastMessageStatus.set(contact, status);
    return status;
  }

  onReportGenerated(event) {
    const { url, incident } = event;
    this.sendMessage(incident.dname, url, incident.dcontact);
    
    this.listeners.forEach(listener => {
      if (listener.onMessageSent) {
        listener.onMessageSent({ url, incident });
      }
    });
  }

  registerListener(listener) {
    this.listeners.push(listener);
  }
}

class AnalyticalComponent {
  constructor(incidentStore) {
    this.componentId = "AC-001";
    this.incidentStore = incidentStore;
    this.lastAnalytics = new AnalyticsResult();
  }

  computeAnalytics() {
    const incidents = this.incidentStore.getAll();
    const result = new AnalyticsResult();
    
    result.totalIncidents = incidents.length;
    result.resolved = incidents.filter(inc => inc.status === "Resolved").length;
    result.unresolved = incidents.filter(inc => inc.status === "Unresolved").length;
    
    // Calculate signals sent and acknowledged
    incidents.forEach(inc => {
      if (inc.meta?.signalSent) result.signalsSent++;
      if (inc.meta?.signalAcknowledged) result.signalsAcknowledged++;
      if (inc.meta?.concurrentViolations > 1) {
        result.concurrentEvents = Math.max(result.concurrentEvents, inc.meta.concurrentViolations);
      }
    });
    
    this.lastAnalytics = result;
    return result;
  }

  getMetric(metricName) {
    const analytics = this.computeAnalytics();
    return analytics[metricName];
  }

  onDataChange() {
    this.computeAnalytics();
  }
}

class PrivacyComponent {
  constructor(incidentStore) {
    this.componentId = "PC-001";
    this.retentionDays = 60;
    this.incidentStore = incidentStore;
    this.lastRun = null;
  }

  runCleanup() {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - this.retentionDays);
    
    const incidents = this.incidentStore.getAll();
    const deletedIds = [];
    
    incidents.forEach(inc => {
      if (this.shouldDelete(inc, cutoff)) {
        this.incidentStore.deleteIncident(inc.incNo);
        deletedIds.push(inc.incNo);
      }
    });
    
    this.lastRun = new Date();
    return deletedIds;
  }

  shouldDelete(inc, cutoff) {
    return inc.status === "Resolved" && inc.dtimestamp < cutoff;
  }

  setRetentionDays(days) {
    this.retentionDays = days;
  }
}

class AutoUpdateComponent {
  constructor() {
    this.componentId = "AU-001";
    this.updateServerUrl = "https://updates.enforcement.gov";
    this.lastChecked = null;
    this.configuredThreshold = 50.0;
    this.listeners = [];
  }

  checkForUpdates() {
    return {
      threshold: this.configuredThreshold,
      version: "1.0.0",
      notes: "No updates available"
    };
  }

  applyUpdate(pkg) {
    this.configuredThreshold = pkg.threshold;
    this.notifyComponents();
  }

  notifyComponents() {
    this.listeners.forEach(listener => {
      if (listener.setThreshold) {
        listener.setThreshold(this.configuredThreshold);
      }
    });
  }

  registerListener(listener) {
    this.listeners.push(listener);
  }
}

class VehicleActuatorComponent {
  constructor() {
    this.componentId = "VAC-001";
    this.activeSignals = new Map();
    this.signalQueue = [];
    this.maxConcurrentSignals = 3;
    this.signalTimeout = 5000;
    this.listeners = [];
  }

  sendViolationSignal(vehicleInfo, violationData) {
    const signalId = `SIG-${Date.now()}-${vehicleInfo.licenseNo}`;
    
    const signalData = {
      signalId,
      licenseNo: vehicleInfo.licenseNo,
      onboardUnitId: vehicleInfo.onboardUnitId,
      violationSpeed: violationData.speed,
      threshold: violationData.threshold,
      location: violationData.location,
      timestamp: new Date(),
      status: 'pending',
      attempts: 0,
      maxAttempts: 3
    };

    this.signalQueue.push(signalData);
    this.processSignalQueue();
    
    return signalData;
  }

  processSignalQueue() {
    const availableSlots = this.maxConcurrentSignals - this.activeSignals.size;
    
    for (let i = 0; i < Math.min(availableSlots, this.signalQueue.length); i++) {
      const signal = this.signalQueue.shift();
      this.sendSignalToVehicle(signal);
    }
  }

  sendSignalToVehicle(signalData) {
    signalData.attempts++;
    signalData.status = 'transmitting';
    this.activeSignals.set(signalData.signalId, signalData);

    setTimeout(() => {
      const success = Math.random() > 0.1;
      
      if (success) {
        signalData.status = 'delivered';
        signalData.acknowledged = Math.random() > 0.3;
        signalData.deliveryTime = new Date();
        
        this.notifyListeners('signal_delivered', signalData);
        
        if (signalData.acknowledged) {
          this.notifyListeners('signal_acknowledged', signalData);
        }
      } else if (signalData.attempts < signalData.maxAttempts) {
        signalData.status = 'retrying';
        this.signalQueue.push(signalData);
      } else {
        signalData.status = 'failed';
        this.notifyListeners('signal_failed', signalData);
      }
      
      this.activeSignals.delete(signalData.signalId);
      this.processSignalQueue();
    }, 1000 + Math.random() * 2000);
  }

  getActiveSignals() {
    return Array.from(this.activeSignals.values());
  }

  getQueueLength() {
    return this.signalQueue.length;
  }

  registerListener(listener) {
    this.listeners.push(listener);
  }

  notifyListeners(eventType, data) {
    this.listeners.forEach(listener => {
      if (listener.onSignalEvent) {
        listener.onSignalEvent(eventType, data);
      }
    });
  }
}

class ViolationDetectionComponent {
  constructor() {
    this.vThreshold = 50.0;
    this.lastSpeed = 0;
    this.componentId = "VD-001";
    this.updatedAt = new Date();
    this.listeners = [];
    this.activeViolations = new Set();
    this.violationQueue = [];
    this.processing = false;
    this.violationHistory = [];
  }

  setThreshold(th) {
    this.vThreshold = th;
    this.updatedAt = new Date();
  }

  getThreshold() {
    return this.vThreshold;
  }

  receiveSpeed(licensePlate, speed) {
    const violationId = `VIO-${Date.now()}-${licensePlate}`;
    const violationData = {
      violationId,
      licensePlate,
      speed,
      timestamp: new Date(),
      threshold: this.vThreshold,
      isViolation: speed > this.vThreshold
    };

    if (violationData.isViolation) {
      this.violationHistory.push(violationData);
      this.violationQueue.push(violationData);
      this.processViolations();
      return violationData;
    }
    return null;
  }

  async processViolations() {
    if (this.processing || this.violationQueue.length === 0) return;
    
    this.processing = true;
    
    const concurrentBatch = this.violationQueue.splice(0, 3);
    
    await Promise.all(concurrentBatch.map(async (violation) => {
      this.activeViolations.add(violation.violationId);
      
      await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 1000));
      
      if (violation.isViolation) {
        const event = { 
          violation: true, 
          speed: violation.speed, 
          licensePlate: violation.licensePlate,
          timestamp: violation.timestamp,
          concurrentCount: concurrentBatch.length
        };
        
        // Directly trigger listeners
        this.listeners.forEach(listener => {
          if (listener.onViolationEvent) {
            listener.onViolationEvent(event);
          }
        });
      }
      
      this.activeViolations.delete(violation.violationId);
    }));
    
    this.processing = false;
    
    if (this.violationQueue.length > 0) {
      setTimeout(() => this.processViolations(), 100);
    }
  }

  checkViolation(speed) {
    return speed > this.vThreshold;
  }

  getActiveViolationCount() {
    return this.activeViolations.size;
  }

  getQueueLength() {
    return this.violationQueue.length;
  }

  getViolationHistory() {
    return [...this.violationHistory];
  }

  registerListener(listener) {
    this.listeners.push(listener);
  }

  unregisterListener(listener) {
    this.listeners = this.listeners.filter(l => l !== listener);
  }
}

class CameraGPSComponent {
  constructor() {
    this.cameraId = "CAM-001";
    this.gpsModuleId = "GPS-001";
    this.lastImages = new Map();
    this.lastLocations = new Map();
    this.lastTimestamps = new Map();
    this.isFlashEnabled = true;
    this.componentId = "CG-001";
    this.listeners = [];
    this.captureQueue = [];
    this.processing = false;
    this.maxConcurrentCaptures = 2;
    this.simulationCounter = 0;
  }

  onViolationEvent(event) {
    if (event.violation) {
      this.captureQueue.push(event);
      this.processCaptureQueue();
    }
  }

  async processCaptureQueue() {
    if (this.processing || this.captureQueue.length === 0) return;
    
    this.processing = true;
    
    const batchSize = Math.min(this.maxConcurrentCaptures, this.captureQueue.length);
    const batch = this.captureQueue.splice(0, batchSize);
    
    await Promise.all(batch.map(async (violation) => {
      const image = this.captureImage();
      const location = this.getGPS();
      const timestamp = this.getTimestamp();
      
      this.lastImages.set(violation.licensePlate, image);
      this.lastLocations.set(violation.licensePlate, location);
      this.lastTimestamps.set(violation.licensePlate, timestamp);
      
      await new Promise(resolve => setTimeout(resolve, 800 + Math.random() * 700));
      
      this.emitImageEvent(image, location, timestamp, violation);
    }));
    
    this.processing = false;
    
    if (this.captureQueue.length > 0) {
      setTimeout(() => this.processCaptureQueue(), 200);
    }
  }

  captureImage() {
    // We are trying to return empty image to trigger camera tampering for every 3rd simulation
    if (this.simulationCounter % 3 === 0) {
      return []; // Empty array triggers tampering detection
    }
    
    // Normal image capture for other simulations
    return new Array(100).fill(0).map(() => new Array(100).fill(Math.random() * 255));
  }

  getGPS() {
    return new Location(
      33.4242 + (Math.random() * 0.1 - 0.05), 
      -111.9281 + (Math.random() * 0.1 - 0.05)
    );
  }

  getTimestamp() {
    return new Date();
  }

  emitImageEvent(image, location, timestamp, violation) {
    const event = { 
      image, 
      location, 
      timestamp, 
      speed: violation.speed,
      licensePlate: violation.licensePlate,
      concurrentViolations: violation.concurrentCount || 1
    };
    
    this.listeners.forEach(listener => {
      if (listener.onImageEvent) {
        listener.onImageEvent(event);
      }
    });
  }

  getImageForVehicle(licensePlate) {
    return this.lastImages.get(licensePlate);
  }

  getLocationForVehicle(licensePlate) {
    return this.lastLocations.get(licensePlate);
  }

  registerListener(listener) {
    this.listeners.push(listener);
  }

  incrementSimulationCounter() {
    this.simulationCounter++;
  }
}

class IncidentLoggingComponent {
  constructor(database, vehicleActuator) {
    this.componentId = "IL-001";
    this.inNoCounter = 0;
    this.database = database;
    this.vehicleActuator = vehicleActuator;
    this.defaultStatus = "Unresolved";
    this.listeners = [];
    this.concurrentIncidents = 0;
  }

  logIncident(name, contact, location, timestamp, speed, licenseNo, concurrentCount = 1) {
    this.inNoCounter++;
    
    const incident = new IncidentRecord(
      this.inNoCounter,
      this.defaultStatus,
      name,
      contact,
      location,
      timestamp,
      licenseNo,
      speed
    );
    
    incident.meta.concurrentViolations = concurrentCount;
    this.concurrentIncidents = Math.max(this.concurrentIncidents, concurrentCount);
    
    if (this.vehicleActuator) {
      const vehicleInfo = { licenseNo, onboardUnitId: `V2X-${licenseNo}` };
      const violationData = { speed, threshold: 50, location };
      const signal = this.vehicleActuator.sendViolationSignal(vehicleInfo, violationData);
      
      incident.meta.signalSent = true;
      incident.meta.signalId = signal.signalId;
      incident.meta.signalTimestamp = signal.timestamp;
    }
    
    this.database.insertIncident(incident);
    
    // Notify all the listeners
    this.listeners.forEach(listener => {
      if (listener.onIncidentLogged) {
        listener.onIncidentLogged(incident);
      }
    });
    
    return incident;
  }

  updateSignalStatus(incidentId, signalId, acknowledged) {
    const incident = this.getIncidentById(incidentId);
    if (incident && incident.meta.signalId === signalId) {
      incident.meta.signalAcknowledged = acknowledged;
      this.database.updateIncident(incident);
      return true;
    }
    return false;
  }

  getEntries() {
    return this.database.getAll();
  }

  getIncidentById(id) {
    return this.database.getAll().find(inc => inc.incNo === id);
  }

  deleteIncident(id) {
    return this.database.deleteIncident(id);
  }

  updateIncidentStatus(id, status) {
    const incident = this.getIncidentById(id);
    if (incident) {
      incident.status = status;
      this.database.updateIncident(incident);
    }
  }

  registerListener(listener) {
    this.listeners.push(listener);
  }

  getConcurrentIncidentStats() {
    return {
      maxConcurrent: this.concurrentIncidents,
      totalIncidents: this.inNoCounter
    };
  }
}

class VehicleInfoComponent {
  constructor(vehicleDB) {
    this.componentId = "VI-001";
    this.vehicleDB = vehicleDB;
    this.lastLicenseNo = "";
    this.lastName = "";
    this.lastContact = "";
    this.lastLookupTime = null;
    this.alarmV = false;
    this.listeners = [];
    this.lookupCache = new Map();
  }

  lookup(licenseNo) {
    if (this.lookupCache.has(licenseNo)) {
      return this.lookupCache.get(licenseNo);
    }
    
    const record = this.vehicleDB.find(licenseNo);
    if (record) {
      this.lookupCache.set(licenseNo, record);
    }
    return record;
  }

  onLicenseEvent(event) {
    this.lastLicenseNo = event.licenseNo;
    this.lastLookupTime = new Date();
    
    const record = this.lookup(event.licenseNo);
    
    if (record) {
      this.lastName = record.ownerName;
      this.lastContact = record.contactNumber;
      this.alarmV = false;
      
      const vehicleEvent = {
        licenseNo: event.licenseNo,
        name: record.ownerName,
        contact: record.contactNumber,
        location: event.location,
        timestamp: event.timestamp,
        speed: event.speed,
        vehicleType: record.vehicleType,
        address: record.address,
        registrationDate: record.registrationDate,
        insuranceExpiry: record.insuranceExpiry
      };
      
      this.listeners.forEach(listener => {
        if (listener.onVehicleFound) {
          listener.onVehicleFound(vehicleEvent);
        }
      });
    } else {
      this.raiseAlarmV();
    }
  }

  raiseAlarmV() {
    this.alarmV = true;
    this.listeners.forEach(listener => {
      if (listener.onVehicleNotFound) {
        listener.onVehicleNotFound();
      }
    });
  }

  isAlarmV() {
    return this.alarmV;
  }

  registerListener(listener) {
    this.listeners.push(listener);
  }

  clearCache() {
    this.lookupCache.clear();
  }
}

class VehicleDatabase {
  constructor() {
    this.records = [];
  }

  async loadFromCSV(filePath) {
    try {
      const response = await fetch(filePath);
      const csvText = await response.text();
      
      return new Promise((resolve, reject) => {
        Papa.parse(csvText, {
          header: true,
          skipEmptyLines: true,
          complete: (results) => {
            const newRecords = results.data.map(row => {
              try {
                return new VehicleRecord(
                  row.licensePlate || row['License Plate'] || row.licenseNo || '',
                  row.ownerName || row['Owner Name'] || row.name || '',
                  row.contactNumber || row['Contact Number'] || row.contact || '',
                  row.address || row['Address'] || 'Unknown',
                  row.vehicleType || row['Vehicle Type'] || 'Sedan',
                  row.registrationDate || row['Registration Date'] || new Date().toISOString().split('T')[0],
                  row.insuranceExpiry || row['Insurance Expiry'] || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
                );
              } catch (error) {
                console.error('Error parsing row:', row, error);
                return null;
              }
            }).filter(record => record !== null);
            
            this.records = newRecords;
            resolve(newRecords.length);
          },
          error: (error) => {
            reject(error);
          }
        });
      });
    } catch (error) {
      console.error('Error loading CSV file:', error);
      // Load default records if CSV fails, which we have added in the below function
      this.records = this.getDefaultRecords();
      return this.records.length;
    }
  }

  getDefaultRecords() {
    return [
      new VehicleRecord('ABC123', 'John Doe', '+1-555-0101', '123 Main St, Tempe, AZ', 'Sedan', '2023-01-15', '2024-12-31'),
      new VehicleRecord('XYZ789', 'Jane Smith', '+1-555-0202', '456 Elm St, Phoenix, AZ', 'SUV', '2022-06-20', '2023-11-30'),
      new VehicleRecord('DEF456', 'Bob Johnson', '+1-555-0303', '789 Oak St, Scottsdale, AZ', 'Truck', '2021-03-10', '2024-06-15'),
      new VehicleRecord('GHI012', 'Alice Williams', '+1-555-0404', '321 Pine St, Mesa, AZ', 'Sedan', '2023-05-12', '2024-08-15'),
      new VehicleRecord('JKL345', 'Charlie Brown', '+1-555-0505', '654 Maple St, Chandler, AZ', 'Van', '2022-11-30', '2024-03-20'),
      new VehicleRecord('MNO678', 'David Wilson', '+1-555-0606', '987 Birch St, Glendale, AZ', 'Motorcycle', '2023-02-14', '2024-09-30'),
    ];
  }

  find(licenseNo) {
    return this.records.find(r => r.licenseNo === licenseNo);
  }

  addRecord(record) {
    this.records.push(record);
  }

  bulkImport(csvData) {
    const newRecords = csvData.map(row => {
      try {
        return new VehicleRecord(
          row.licensePlate || row['License Plate'] || row.licenseNo || '',
          row.ownerName || row['Owner Name'] || row.name || '',
          row.contactNumber || row['Contact Number'] || row.contact || '',
          row.address || row['Address'] || 'Unknown',
          row.vehicleType || row['Vehicle Type'] || 'Sedan',
          row.registrationDate || row['Registration Date'] || new Date().toISOString().split('T')[0],
          row.insuranceExpiry || row['Insurance Expiry'] || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
        );
      } catch (error) {
        console.error('Error parsing row:', row, error);
        return null;
      }
    }).filter(record => record !== null);
    
    this.records = [...this.records, ...newRecords];
    return newRecords.length;
  }

  exportToCSV() {
    const headers = ['License Plate', 'Owner Name', 'Contact Number', 'Address', 'Vehicle Type', 'Registration Date', 'Insurance Expiry'];
    const rows = this.records.map(record => [
      record.licenseNo,
      record.ownerName,
      record.contactNumber,
      record.address,
      record.vehicleType,
      record.registrationDate.toISOString().split('T')[0],
      record.insuranceExpiry.toISOString().split('T')[0]
    ]);
    return [headers, ...rows].map(row => row.join(',')).join('\n');
  }

  clear() {
    this.records = [];
  }

  getVehiclesWithV2X() {
    return this.records.filter(record => record.onboardUnitId);
  }

  getAll() {
    return [...this.records];
  }
}

const SpeedEnforcementSystem = () => {
  const [systemState, setSystemState] = useState('idle');
  const [threshold, setThreshold] = useState(50);
  const [logs, setLogs] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [analytics, setAnalytics] = useState({
    total: 0,
    resolved: 0,
    unresolved: 0,
    signalsSent: 0,
    signalsAcknowledged: 0,
    maxConcurrent: 0
  });
  const [vehicleCount, setVehicleCount] = useState(0);
  const [isSimulating, setIsSimulating] = useState(false);
  const [activeSignals, setActiveSignals] = useState([]);
  const [concurrentStats, setConcurrentStats] = useState({
    active: 0,
    queue: 0,
    maxConcurrent: 0
  });
  const [violatingVehicles, setViolatingVehicles] = useState([]);
  const [activeTab, setActiveTab] = useState('violations');
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [simulationHistory, setSimulationHistory] = useState([]);
  const [simulationCount, setSimulationCount] = useState(0);

  const [components] = useState(() => {
    const vehicleDB = new VehicleDatabase();
    const violationDB = new ViolationDatabase();
    const vehicleActuator = new VehicleActuatorComponent();
    
    const violationDetector = new ViolationDetectionComponent();
    const cameraGPS = new CameraGPSComponent();
    const tamperingDetector = new TamperingDetectionComponent();
    const anomalyDetector = new AnomalyDetectionComponent();
    const imageToText = new ImageToTextComponent();
    const vehicleInfo = new VehicleInfoComponent(vehicleDB);
    const incidentLogger = new IncidentLoggingComponent(violationDB, vehicleActuator);
    const reportGenerator = new ReportGenerationComponent();
    const messaging = new MessagingComponent();
    const analyticalComp = new AnalyticalComponent(violationDB);
    const privacyComp = new PrivacyComponent(violationDB);
    const autoUpdate = new AutoUpdateComponent();

    violationDetector.registerListener(cameraGPS);
    cameraGPS.registerListener(tamperingDetector);
    tamperingDetector.registerListener(imageToText);
    imageToText.registerListener(vehicleInfo);
    
    vehicleInfo.registerListener({
      onVehicleFound: (vehicleEvent) => {
        const concurrentCount = vehicleEvent.concurrentViolations || 1;
        const incident = incidentLogger.logIncident(
          vehicleEvent.name,
          vehicleEvent.contact,
          vehicleEvent.location,
          vehicleEvent.timestamp,
          vehicleEvent.speed,
          vehicleEvent.licenseNo,
          concurrentCount
        );
        reportGenerator.onIncidentLogged(incident);
      },
      onVehicleNotFound: () => {
        addLog(`🚨 Vehicle not found in database for license: ${vehicleInfo.lastLicenseNo}`, 'error');
      }
    });

    reportGenerator.registerListener(messaging);
    autoUpdate.registerListener(violationDetector);

    // Signal event listener
    vehicleActuator.registerListener({
      onSignalEvent: (eventType, signalData) => {
        if (eventType === 'signal_delivered') {
          addLog(`📡 V2X Signal delivered to ${signalData.licenseNo}`, 'success');
        } else if (eventType === 'signal_acknowledged') {
          addLog(`✅ Vehicle ${signalData.licenseNo} acknowledged violation signal`, 'success');
          // Update the incident with signal acknowledgment
          incidentLogger.updateSignalStatus(
            parseInt(signalData.signalId.split('-')[2]),
            signalData.signalId,
            true
          );
        }
      }
    });

    // Listen for incident logging to update violating vehicles list
    incidentLogger.registerListener({
      onIncidentLogged: (incident) => {
        // Update violating vehicles list
        setViolatingVehicles(prev => {
          const newVehicle = {
            licenseNo: incident.licenseNo,
            name: incident.dname,
            contact: incident.dcontact,
            speed: incident.speed,
            location: incident.dlocation,
            timestamp: incident.dtimestamp,
            status: incident.status,
            incidentNo: incident.incNo,
            signalSent: incident.meta.signalSent,
            signalAcknowledged: incident.meta.signalAcknowledged
          };
        
          setSimulationHistory(prev => [
            ...prev,
            { ...newVehicle, simulationTime: new Date().toLocaleTimeString() }
          ]);
        
          return [...prev, newVehicle];
        });        
      }
    });

    return {
      violationDetector,
      cameraGPS,
      tamperingDetector,
      anomalyDetector,
      imageToText,
      vehicleInfo,
      incidentLogger,
      reportGenerator,
      messaging,
      analyticalComp,
      privacyComp,
      autoUpdate,
      vehicleActuator,
      violationDB,
      vehicleDB
    };
  });

  const addLog = (message, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    const logEntry = { message, type, timestamp };
    setLogs(prev => [logEntry, ...prev].slice(-50)); // Keep last 50 logs
  };

  const addAlert = (message, type) => {
    setAlerts(prev => [...prev, { id: Date.now(), message, type }]);
    setTimeout(() => {
      setAlerts(prev => prev.slice(1));
    }, 5000);
  };

  useEffect(() => {
    // Load vehicle data from CSV file on component mount
    const loadVehicleData = async () => {
      try {
        const csvPath = './vehicle_data.csv';
        const count = await components.vehicleDB.loadFromCSV(csvPath);
        const message = `Dataset loaded with ${count} vehicles`;
        addLog(`📊 ${message}`, 'info');
        addAlert(message, 'success');
      } catch (error) {
        const message = 'Using default vehicle data';
        addLog(`❌ Error loading vehicle data: ${error.message}. ${message}`, 'error');
        addAlert(message, 'warning');
      }
    };

    loadVehicleData();

    const interval = setInterval(() => {
      setConcurrentStats({
        active: components.violationDetector.getActiveViolationCount(),
        queue: components.violationDetector.getQueueLength(),
        maxConcurrent: components.incidentLogger.getConcurrentIncidentStats().maxConcurrent
      });
      
      setActiveSignals(components.vehicleActuator.getActiveSignals());
      
      // Update analytics from the database
      const allIncidents = components.violationDB.getAll();
      const resolvedCount = allIncidents.filter(inc => inc.status === "Resolved").length;
      const signalsSentCount = allIncidents.filter(inc => inc.meta?.signalSent).length;
      const signalsAckCount = allIncidents.filter(inc => inc.meta?.signalAcknowledged).length;
      
      setAnalytics({
        total: allIncidents.length,
        resolved: resolvedCount,
        unresolved: allIncidents.length - resolvedCount,
        signalsSent: signalsSentCount,
        signalsAcknowledged: signalsAckCount,
        maxConcurrent: Math.max(0, ...allIncidents.map(inc => inc.meta?.concurrentViolations || 0))
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const simulateTraffic = () => {
    if (isSimulating) return;
    
    setIsSimulating(true);
    setSystemState('processing');
    
    // Increment simulation counter
    const newSimulationCount = simulationCount + 1;
    setSimulationCount(newSimulationCount);
    
    // Update camera simulation counter
    components.cameraGPS.incrementSimulationCounter();
    
    // Reset anomaly detector for this simulation
    components.anomalyDetector.reset();
    
    // Clear previous logs to show only current simulation
    setLogs([{ 
      message: '🚦 Starting traffic simulation...', 
      type: 'info', 
      timestamp: new Date().toLocaleTimeString() 
    }]);
    
    // Check if this is a camera tampering simulation (every 3rd simulation)
    const isTamperingSimulation = newSimulationCount % 3 === 0;
    
    if (isTamperingSimulation) {
      addLog('🔴 CAMERA TAMPERING TEST ENABLED for this simulation', 'warning');
      addLog('📸 Camera will return empty image frames to trigger tampering detection', 'warning');
    } else {
      addLog('📸 Camera operating normally for this simulation', 'info');
    }
    
    // Get all vehicles from database
    const vehicles = components.vehicleDB.getAll();
    let violationCount = 0;
    let anomalyTriggered = false;

    // Max vehicles available based on CSV database
    const maxAvailable = vehicles.length;
    
    // Random simulation between 1–10, but never exceeding available vehicles because
    // you can't simulate more than the number of available vehicles
    const simVehicleCount = Math.min(Math.floor(Math.random() * 10) + 1, maxAvailable);
    
    setVehicleCount(simVehicleCount);
    
    // Select the first simVehicleCount vehicles
    const selectedVehicles = vehicles.slice(0, simVehicleCount);
    
    addLog(`🚗 Simulating ${simVehicleCount} vehicles on the road`, 'info');
    addLog(`⚡ Speed threshold: ${threshold} mph`, 'info');
    
    selectedVehicles.forEach((vehicle, index) => {
      setTimeout(() => {
        // Generate random speed - ensure at least 60% chance of violation for testing
        const speed = Math.random() > 0.4 ? 
          Math.floor(Math.random() * 30) + threshold + 1 : // Over threshold
          Math.floor(Math.random() * 20) + threshold - 10; // Under threshold
        
        addLog(`📊 Vehicle ${index + 1}: ${vehicle.licenseNo} detected at ${speed} mph`, 'info');
        
        // Check for violation
        const violation = components.violationDetector.receiveSpeed(vehicle.licenseNo, speed);
        
        if (violation?.isViolation) {
          violationCount++;
          
          // Test anomaly detection on every 2nd violation
          if (violationCount % 2 === 0) {
            const anomalyTriggered = components.anomalyDetector.triggerAnomalyTest();
            if (anomalyTriggered) {
              addLog(`⚡ ANOMALY DETECTION TRIGGERED on violation #${violationCount}`, 'warning');
              addLog('   Rapid violation pattern detected - potential system attack', 'warning');
            }
          }
          
          addLog(`⚠️ VIOLATION DETECTED! ${vehicle.licenseNo} exceeded ${threshold} mph limit at ${speed} mph`, 'warning');
          addLog(`   Vehicle Owner: ${vehicle.ownerName}`, 'warning');
          addLog(`   Vehicle Type: ${vehicle.vehicleType}`, 'warning');
          addLog(`   Contact: ${vehicle.contactNumber}`, 'warning');
          addLog(`   📸 Camera activated: Capturing license plate image`, 'info');
          
          if (isTamperingSimulation) {
            addLog('   🔴 Camera tampering simulation: Empty image frame generated', 'warning');
          }
          
          addLog(`   🔍 OCR Processing: Extracting license plate number`, 'info');
          addLog(`   📡 Sending V2X violation signal to vehicle...`, 'info');
        } else {
          addLog(`✅ Vehicle ${vehicle.licenseNo} within speed limit (${speed} mph)`, 'success');
        }
        
        // Last vehicle, show summary
        if (index === selectedVehicles.length - 1) {
          setTimeout(() => {
            addLog(`📋 Simulation Complete!`, 'info');
            addLog(`   Total Vehicles: ${selectedVehicles.length}`, 'info');
            addLog(`   Violations Detected: ${violationCount}`, violationCount > 0 ? 'warning' : 'success');
            addLog(`   V2X Signals Sent: ${violationCount}`, 'info');
            
            if (isTamperingSimulation) {
              addLog(`🔴 This was a CAMERA TAMPERING simulation (Simulation #${newSimulationCount})`, 'warning');
            }
            
            if (violationCount >= 2 && components.anomalyDetector.checkAnomaly()) {
              addLog(`⚡ ANOMALY DETECTED: Too many violations in short time period`, 'error');
            }
            
            if (violationCount === 0) {
              addLog(`🎉 All vehicles are following speed limits!`, 'success');
            } else {
              addLog(`🚨 ${violationCount} violation(s) need enforcement action`, 'warning');
            }
            
            setIsSimulating(false);
            setSystemState('idle');
          }, 1500);
        }
      }, index * 800); // Delay between vehicles
    });
  };

  const getVehicleDetails = (licenseNo) => {
    return components.vehicleDB.find(licenseNo);
  };

  const VehicleDetailsPanel = ({ vehicle }) => {
    if (!vehicle) return null;
    
    const vehicleInfo = getVehicleDetails(vehicle.licenseNo);
    
    return (
      <div className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 rounded-2xl p-6 border border-blue-400/30">
        <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
          <Car className="text-blue-400" />
          Vehicle Details: {vehicle.licenseNo}
        </h3>
        
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-3">
            <div>
              <p className="text-blue-300 text-sm">Owner Name</p>
              <p className="text-white font-semibold flex items-center gap-2">
                <User size={16} />
                {vehicleInfo?.ownerName || 'N/A'}
              </p>
            </div>
            
            <div>
              <p className="text-blue-300 text-sm">Contact Number</p>
              <p className="text-white font-semibold flex items-center gap-2">
                <Phone size={16} />
                {vehicleInfo?.contactNumber || 'N/A'}
              </p>
            </div>
            
            <div>
              <p className="text-blue-300 text-sm">Address</p>
              <p className="text-white font-semibold flex items-center gap-2">
                <MapPin size={16} />
                {vehicleInfo?.address || 'N/A'}
              </p>
            </div>
          </div>
          
          <div className="space-y-3">
            <div>
              <p className="text-blue-300 text-sm">Vehicle Type</p>
              <p className="text-white font-semibold">{vehicleInfo?.vehicleType || 'N/A'}</p>
            </div>
            
            <div>
              <p className="text-blue-300 text-sm">Registration Date</p>
              <p className="text-white font-semibold flex items-center gap-2">
                <Calendar size={16} />
                {vehicleInfo?.registrationDate?.toLocaleDateString() || 'N/A'}
              </p>
            </div>
            
            <div>
              <p className="text-blue-300 text-sm">Insurance Expiry</p>
              <p className="text-white font-semibold flex items-center gap-2">
                <FileWarning size={16} />
                {vehicleInfo?.insuranceExpiry?.toLocaleDateString() || 'N/A'}
              </p>
            </div>
          </div>
        </div>
        
        <div className="mt-6 pt-4 border-t border-blue-400/30">
          <h4 className="text-lg font-bold text-white mb-3">Violation Details</h4>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-blue-300 text-sm">Speed Detected</p>
              <p className="text-red-400 font-bold text-xl">{vehicle.speed} mph</p>
            </div>
            <div>
              <p className="text-blue-300 text-sm">Speed Limit</p>
              <p className="text-green-400 font-bold text-xl">{threshold} mph</p>
            </div>
            <div>
              <p className="text-blue-300 text-sm">Excess Speed</p>
              <p className="text-yellow-400 font-bold text-xl">{vehicle.speed - threshold} mph</p>
            </div>
            <div>
              <p className="text-blue-300 text-sm">Violation Status</p>
              <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                vehicle.status === 'Resolved' 
                  ? 'bg-green-500/30 text-green-300' 
                  : 'bg-yellow-500/30 text-yellow-300'
              }`}>
                {vehicle.status}
              </span>
            </div>
          </div>
          
          <div className="mt-4 space-y-2">
            <div className="flex items-center gap-2">
              <Wifi size={16} className={vehicle.signalSent ? "text-cyan-400" : "text-gray-400"} />
              <span className={`text-sm ${vehicle.signalSent ? "text-cyan-300" : "text-gray-400"}`}>
                V2X Signal: {vehicle.signalSent ? 'Sent' : 'Not Sent'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle size={16} className={vehicle.signalAcknowledged ? "text-green-400" : "text-gray-400"} />
              <span className={`text-sm ${vehicle.signalAcknowledged ? "text-green-300" : "text-gray-400"}`}>
                Signal Acknowledged: {vehicle.signalAcknowledged ? 'Yes' : 'No'}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-900 to-slate-950 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="relative overflow-hidden bg-gradient-to-r from-blue-600/20 to-purple-600/20 backdrop-blur-xl rounded-3xl p-8 mb-6 border border-blue-400/30 shadow-2xl">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 to-purple-500/10 animate-pulse"></div>
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-4">
                <div className="bg-gradient-to-br from-blue-500 to-cyan-500 p-4 rounded-2xl shadow-lg">
                  <Radio className="text-white" size={32} />
                </div>
                <div>
                  <h1 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300 mb-2">
                    Resilient CPS Speed Enforcement
                  </h1>
                  <p className="text-blue-300 text-lg flex items-center gap-2">
                    <Wifi className="text-green-400" size={18} />
                    <span className="inline-block w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
                    V2X Vehicle Communication
                  </p>
                </div>
              </div>
              <div className="hidden md:flex items-center gap-4">
                <div className="flex items-center gap-2 bg-black/30 px-4 py-2 rounded-xl">
                  <div className={`w-3 h-3 rounded-full ${systemState === 'idle' ? 'bg-green-400' : 'bg-yellow-400'} animate-pulse`}></div>
                  <span className="text-white font-semibold">{systemState.toUpperCase()}</span>
                </div>
                <div className="flex items-center gap-2 bg-purple-500/30 px-4 py-2 rounded-xl">
                  <Users size={18} className="text-purple-300" />
                  <span className="text-white font-semibold">Violations: {violatingVehicles.length}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Alerts */}
        <div className="fixed top-6 right-6 z-50 space-y-2">
          {alerts.map(alert => (
            <div
              key={alert.id}
              className={`${
                alert.type === 'success' ? 'bg-green-500' :
                alert.type === 'warning' ? 'bg-yellow-500' :
                'bg-red-500'
              } text-white px-6 py-3 rounded-lg shadow-lg flex items-center gap-2 animate-pulse`}
            >
              <AlertTriangle size={20} />
              {alert.message}
            </div>
          ))}
        </div>

        {/* V2X Signal Status Panel */}
        {activeSignals.length > 0 && (
          <div className="mb-6 bg-gradient-to-r from-cyan-600/20 to-blue-600/20 backdrop-blur-xl rounded-2xl p-4 border border-cyan-400/30">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-cyan-500/30 p-2 rounded-lg">
                  <Wifi className="text-cyan-300" size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-cyan-300">Active V2X Signals</h3>
                  <p className="text-cyan-400/70 text-sm">Sending violation alerts to vehicles</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                {activeSignals.map(signal => (
                  <div key={signal.signalId} className="flex items-center gap-2 bg-black/30 px-3 py-1 rounded-lg">
                    <Car size={14} className="text-cyan-300" />
                    <span className="text-white text-sm">{signal.licenseNo}</span>
                    <div className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse"></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Controls */}
          <div className="lg:col-span-1 space-y-6">
            <div className="relative bg-gradient-to-br from-blue-600/20 to-indigo-600/20 backdrop-blur-xl rounded-2xl p-6 border border-blue-400/40 shadow-2xl">
              <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                <div className="bg-gradient-to-br from-blue-500 to-cyan-500 p-3 rounded-xl shadow-lg">
                  <Radio className="text-white" size={24} />
                </div>
                Traffic Simulation
              </h2>
              
              <div className="space-y-4">
                <div>
                  <label className="text-blue-300 text-sm mb-3 block font-semibold">
                    Speed Threshold (mph)
                  </label>
                  <input
                    type="number"
                    value={threshold}
                    onChange={(e) => {
                      const newThreshold = Number(e.target.value);
                      setThreshold(newThreshold);
                      components.violationDetector.setThreshold(newThreshold);
                      addLog(`⚙️ Threshold updated to ${newThreshold} mph`, 'info');
                    }}
                    className="w-full bg-gradient-to-r from-blue-900/50 to-indigo-900/50 text-white text-xl font-bold px-6 py-4 rounded-xl border-2 border-blue-400/50 focus:outline-none focus:border-cyan-400"
                  />
                </div>

                {/* Camera Tampering Indicator */}
                {(simulationCount + 1) % 3 === 0 && (
                  <div className="bg-gradient-to-r from-red-500/20 to-orange-500/20 border border-red-400/50 rounded-xl p-3">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                      <span className="text-red-300 font-semibold text-sm">
                        🔴 Camera Tampering Test ACTIVE (Simulation #{simulationCount + 1})
                      </span>
                    </div>
                  </div>
                )}

                <div className="space-y-3">
                  <button
                    onClick={simulateTraffic}
                    disabled={isSimulating}
                    className={`w-full text-white px-6 py-4 rounded-xl font-bold transition-all shadow-2xl ${
                      isSimulating 
                        ? 'bg-gradient-to-r from-gray-600 to-gray-700 cursor-not-allowed' 
                        : 'bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 hover:shadow-purple-500/50'
                    }`}
                  >
                    {isSimulating ? (
                      <span className="flex items-center justify-center gap-2">
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        Simulating Traffic...
                      </span>
                    ) : (
                      `🚦 Simulate Traffic (${simulationCount + 1})`
                    )}
                  </button>
                  
                  <div className="bg-gradient-to-r from-blue-900/30 to-indigo-900/30 rounded-xl p-4 text-center">
                    <div className="text-3xl font-bold text-white mb-1">
                      {vehicleCount}
                    </div>
                    <div className="text-blue-300 text-sm">Vehicles in Last Simulation</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Analytics Panel */}
            <div className="relative bg-gradient-to-br from-purple-600/20 to-pink-600/20 backdrop-blur-xl rounded-2xl p-6 border border-purple-400/40">
              <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                <Database className="text-white" size={24} />
                System Analytics
              </h2>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gradient-to-br from-blue-600/30 to-blue-800/30 rounded-xl p-4 text-center">
                  <p className="text-blue-200 text-xs mb-2">Total Incidents</p>
                  <p className="text-white text-3xl font-bold">{analytics.total}</p>
                </div>
                <div className="bg-gradient-to-br from-green-600/30 to-green-800/30 rounded-xl p-4 text-center">
                  <p className="text-green-200 text-xs mb-2">V2X Signals</p>
                  <p className="text-white text-3xl font-bold">{analytics.signalsSent}</p>
                </div>
                <div className="bg-gradient-to-br from-cyan-600/30 to-cyan-800/30 rounded-xl p-4 text-center">
                  <p className="text-cyan-200 text-xs mb-2">Active Violations</p>
                  <p className="text-white text-3xl font-bold">{violatingVehicles.length}</p>
                </div>
                <div className="bg-gradient-to-br from-yellow-600/30 to-yellow-800/30 rounded-xl p-4 text-center">
                  <p className="text-yellow-200 text-xs mb-2">Acknowledged</p>
                  <p className="text-white text-3xl font-bold">{analytics.signalsAcknowledged}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Middle and Right Columns */}
          <div className="lg:col-span-2 space-y-6">
            {/* Tabs for Violations, Vehicle Details, and Logs */}
            <div className="bg-gradient-to-br from-slate-800/30 to-slate-900/30 backdrop-blur-xl rounded-2xl p-2 border border-slate-600/30">
              <div className="flex space-x-2">
                <button
                  onClick={() => setActiveTab('violations')}
                  className={`flex-1 py-3 px-4 rounded-xl font-semibold transition-all ${
                    activeTab === 'violations' 
                      ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white' 
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <div className="flex items-center justify-center gap-2">
                    <AlertTriangle size={18} />
                    Violating Vehicles ({violatingVehicles.length})
                  </div>
                </button>
                <button
                  onClick={() => {
                    setActiveTab('vehicleDetails');
                    if (violatingVehicles.length > 0 && !selectedVehicle) {
                      setSelectedVehicle(violatingVehicles[0]);
                    }
                  }}
                  className={`flex-1 py-3 px-4 rounded-xl font-semibold transition-all ${
                    activeTab === 'vehicleDetails' 
                      ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white' 
                      : 'text-slate-400 hover:text-white'
                  }`}
                  disabled={violatingVehicles.length === 0}
                >
                  <div className="flex items-center justify-center gap-2">
                    <Car size={18} />
                    Vehicle Details
                  </div>
                </button>
                <button
                  onClick={() => setActiveTab('logs')}
                  className={`flex-1 py-3 px-4 rounded-xl font-semibold transition-all ${
                    activeTab === 'logs' 
                      ? 'bg-gradient-to-r from-green-600 to-emerald-600 text-white' 
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <div className="flex items-center justify-center gap-2">
                    <Activity size={18} />
                    System Logs ({logs.length})
                  </div>
                </button>
              </div>
            </div>

            {/* Tab Content */}
            {activeTab === 'violations' ? (
              <div className="relative bg-gradient-to-br from-red-600/20 to-orange-600/20 backdrop-blur-xl rounded-2xl p-6 border border-red-400/40 h-[500px]">
                <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                  <AlertTriangle className="text-white" size={24} />
                  Violating Vehicles
                </h2>
                
                <div className="space-y-3 h-[calc(100%-5rem)] overflow-y-auto pr-2">
                  {violatingVehicles.length === 0 ? (
                    <div className="h-full flex items-center justify-center">
                      <div className="text-center">
                        <CheckCircle size={48} className="text-green-400 mx-auto mb-4" />
                        <p className="text-green-300 text-lg font-semibold">
                          No Violations Detected
                        </p>
                        <p className="text-green-400/70 text-sm mt-2">
                          All vehicles are within speed limits
                        </p>
                      </div>
                    </div>
                  ) : (
                    violatingVehicles.map((vehicle, index) => (
                      <div
                        key={`${vehicle.licenseNo}-${index}`}
                        onClick={() => {
                          setSelectedVehicle(vehicle);
                          setActiveTab('vehicleDetails');
                        }}
                        className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 rounded-xl p-5 border-2 border-red-400/30 hover:border-red-400/70 hover:bg-red-500/10 transition-all cursor-pointer"
                      >
                        <div className="flex justify-between items-start mb-3">
                          <div className="flex items-center gap-3">
                            <div className="bg-red-500/30 p-2 rounded-lg">
                              <Car className="text-red-300" size={20} />
                            </div>
                            <div>
                              <span className="text-white font-bold text-base">{vehicle.licenseNo}</span>
                              <p className="text-red-300 text-sm">{vehicle.name}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-red-400 font-bold text-xl block">{vehicle.speed} mph</span>
                            <span className="text-yellow-400 text-sm block">+{vehicle.speed - threshold} mph over</span>
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-3 gap-2 text-sm">
                          <div>
                            <p className="text-blue-300 text-xs">Incident #</p>
                            <p className="text-white">INC-{vehicle.incidentNo}</p>
                          </div>
                          <div>
                            <p className="text-blue-300 text-xs">Status</p>
                            <span className={`px-2 py-1 rounded-full text-xs ${
                              vehicle.status === 'Resolved' 
                                ? 'bg-green-500/30 text-green-300' 
                                : 'bg-yellow-500/30 text-yellow-300'
                            }`}>
                              {vehicle.status}
                            </span>
                          </div>
                          <div>
                            <p className="text-blue-300 text-xs">V2X Signal</p>
                            <div className="flex items-center gap-1">
                              <Wifi size={12} className={vehicle.signalSent ? "text-cyan-400" : "text-gray-400"} />
                              <span className={`text-xs ${vehicle.signalAcknowledged ? "text-green-400" : vehicle.signalSent ? "text-yellow-400" : "text-gray-400"}`}>
                                {vehicle.signalAcknowledged ? 'Acknowledged' : vehicle.signalSent ? 'Sent' : 'Pending'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : activeTab === 'vehicleDetails' ? (
              <div className="space-y-6">
                {selectedVehicle ? (
                  <VehicleDetailsPanel vehicle={selectedVehicle} />
                ) : (
                  <div className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 rounded-2xl p-6 border border-blue-400/30 text-center">
                    <Car size={48} className="text-gray-500 mx-auto mb-4" />
                    <p className="text-gray-400 text-lg font-semibold">
                      No Vehicle Selected
                    </p>
                    <p className="text-gray-500 text-sm mt-2">
                      Click on a violating vehicle to view details
                    </p>
                  </div>
                )}
                
                {/* Quick Stats */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-gradient-to-br from-blue-600/20 to-cyan-600/20 rounded-xl p-4 text-center">
                    <p className="text-blue-300 text-xs">Total Simulations</p>
                    <p className="text-white text-2xl font-bold">{simulationCount}</p>
                  </div>
                  <div className="bg-gradient-to-br from-green-600/20 to-emerald-600/20 rounded-xl p-4 text-center">
                    <p className="text-green-300 text-xs">Active Signals</p>
                    <p className="text-white text-2xl font-bold">{activeSignals.length}</p>
                  </div>
                  <div className="bg-gradient-to-br from-purple-600/20 to-pink-600/20 rounded-xl p-4 text-center">
                    <p className="text-purple-300 text-xs">Queue</p>
                    <p className="text-white text-2xl font-bold">{concurrentStats.queue}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="relative bg-gradient-to-br from-cyan-600/20 to-blue-600/20 backdrop-blur-xl rounded-2xl p-6 border border-cyan-400/40 h-[500px]">
                <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                  <Activity className="text-white" size={24} />
                  System Logs
                </h2>
                
                <div className="space-y-2 h-[calc(100%-5rem)] overflow-y-auto pr-2">
                  {logs.length === 0 ? (
                    <div className="h-full flex items-center justify-center">
                      <div className="text-center">
                        <Activity size={48} className="text-cyan-300 mx-auto mb-4" />
                        <p className="text-cyan-300 text-lg font-semibold">
                          System Ready
                        </p>
                        <p className="text-cyan-400/70 text-sm mt-2">
                          Click "Simulate Traffic" to start
                        </p>
                      </div>
                    </div>
                  ) : (
                    logs.map((log, idx) => (
                      <div
                        key={idx}
                        className={`p-3 rounded-xl text-sm ${
                          log.type === 'error' ? 'bg-red-500/20 text-red-200 border-l-4 border-red-500' :
                          log.type === 'warning' ? 'bg-yellow-500/20 text-yellow-200 border-l-4 border-yellow-500' :
                          log.type === 'success' ? 'bg-green-500/20 text-green-200 border-l-4 border-green-500' :
                          'bg-blue-500/20 text-blue-200 border-l-4 border-blue-500'
                        }`}
                      >
                        <div className="flex justify-between items-start gap-3">
                          <span className="flex-1">{log.message}</span>
                          <span className="text-xs opacity-70">{log.timestamp}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SpeedEnforcementSystem;