# Secure AI-Enhanced Clinical Decision Support System for Radiology

## Overview

This project is a full-stack radiology decision-support platform
integrating Artificial Intelligence (AI) with secure medical image
management.\
It assists radiologists by automatically analyzing chest X-rays,
generating diagnostic impressions, and visualizing explainable results
while maintaining data integrity and compliance with healthcare
standards.

## Key Features

• AI-Generated Reports: Vision--Encoder--Decoder + CheXbert for
diagnostic impressions and structured findings.\
• Explainability: Grad-CAM and bounding boxes highlight regions
influencing AI predictions.\
• PACS Integration: Seamless DICOM management using Orthanc Server.\
• User Roles: Radiologist and Administrator interfaces.\
• Dashboard Analytics: Total reports, weekly counts, success rate, and
top disease findings.\
• Search Functionality: Search patients by name, ID, sex, or diagnosis.\
• Dark/Light Themes: Toggle interface for accessibility and comfort.\
• PDF Export: Generate and download AI reports for record keeping.


## Technology Stack

  -----------------------------------------------------------------------
  Layer                        Technology Used
  ---------------------------- ------------------------------------------
  Frontend                     React.js, Axios, Tailwind CSS, Chart.js

  Backend                      FastAPI (Python) and Docker

  Authentication Microservice  Node.js, Express.js

  PACS Integration             Orthanc Server

  AI Models                    Vision-Encoder--Decoder, CheXbert,
                               Grad-CAM

  Environment                  Python 3.12+, Node.js 18+, PowerShell /
                               CMD
  -----------------------------------------------------------------------

## Installation & Setup

1\. Clone the repository:\
<https://bitbucket.org/comp6016-25s2-group-9-secured-radiology-ai-clinical/secured-ai-enhanced-clinical-decision-support-system-for/src/main/>\
cd Radiologist

2\. Get Models from:
<https://drive.google.com/file/d/1BJ6aLJnAb8IrSOSf0CjY_K6i5TPnQKek/view?usp=drive_link>
File name : chexbert.pth in Radiologist\CheXbert\src
Folder name: Mimic_Impression_RRG in Radiologist\rrg_model

3\. Install Orthanc Server\
• Path: C:\\Program Files\\Orthanc Server\\Orthanc.exe\
• Config: C:\\Program Files\\Orthanc
Server\\Configuration\\orthanc.json\
\
4. Setup Python Environment (PowerShell)\
python -m venv rrg_env\
.\\rrg_env\\Scripts\\Activate.ps1\
cd ai-service\
pip install -r requirements.txt\
\
5. Setup Node.js Services\
cd ..\\authbackend\
npm install\
cd ..\\radiologist\
npm install

## How to Run the System

Step 1 -- Start Orthanc Server (PowerShell):\
& \"C:\\Program Files\\Orthanc Server\\Orthanc.exe\" \"C:\\Program
Files\\Orthanc Server\\Configuration\\orthanc.json\"\
\
Step 2 -- Start Node.js Auth Backend (CMD):\
cd radiologist\\authbackend\
node server.js\
\
Step 3 -- Start FastAPI AI Service (PowerShell):\
python -m venv rrg_env\
.\\rrg_env\\Scripts\\Activate.ps1\
cd ..\
cd ai-service\
uvicorn app.main:app \--reload \--port 8000\
\
Step 4 -- Start React Frontend (CMD):\
cd radiologist\
npm start

## Usage Guide

1\. Open your browser and navigate to http://localhost:3899\
2. Login as Radiologist or Administrator.

## Admin 2FA Setup (Using Existing Secret)

> The admin account uses a fixed 2FA secret stored in:\
> authbackend/2fa-secrets.json\
> \
> Steps to Add It in Google Authenticator:\
> 1. Open Google Authenticator on phone.\
> 2. Tap "+" → Enter a setup key manually.\
> 3. Enter the following details:\
> • Account name: Admin\
> • Key: \[SECRET KEY HERE\]\
> 4. Tap Add.\
> 5. The app will now display a 6-digit OTP code.\
> 6. When logging in as admin:\
> • Enter your admin email and password.\
> • When prompted for the OTP, type the 6-digit code from your
> authenticator app.

3. verify the hash chain for audit log: authbackend\audit>node logger.js verify
4. Search or upload patient studies (by Name, ID, Sex, or Diagnosis).\
5. View AI-generated reports with Grad-CAM overlays.\
6. Switch between Overview and Dashboard using the navbar toggle.\
7. Toggle Dark/Light Mode.\
8. Download AI reports as PDFs.
