# CloudVault (S3 Photo Gallery)

CloudVault is a modern, responsive web application for managing and displaying photos. It leverages AWS S3 for robust cloud storage, allowing users to upload, organize, and view images seamlessly with a beautiful user interface.

## ✨ Features
- **Cloud Storage:** Direct integration with AWS S3 for secure and scalable image hosting.
- **Folder Organization:** Organize your photos using S3 folder prefixes.
- **Dynamic Uploads:** Drag-and-drop or standard file selection uploading.
- **One-Click Deletion:** Easily remove images directly from the gallery.
- **Responsive Gallery:** A beautiful Masonry-style grid layout that looks great on desktop and mobile.
- **Lightbox Viewing:** Immersive full-screen image viewing experience.

## 🛠️ Technology Stack
- **Frontend:** Vanilla HTML, modern CSS, JavaScript 
- **Backend:** Node.js, Express.js
- **Cloud/Storage:** AWS S3 (`@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`)
- **File Parsing:** Multer 

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+ recommended)
- An AWS Account with an S3 Bucket set up
- S3 Bucket requires proper CORS settings to allow web access

### Installation

1. Clone the repository:
   ```sh
   git clone https://github.com/pr-04/CloudVault.git
   cd CloudVault
   ```

2. Install dependencies:
   ```sh
   npm install
   ```

3. Environment Variables:
   Duplicate the `.env.example` file, rename it to `.env`, and provide your AWS credentials:
   ```env
   PORT=3000
   AWS_REGION=your_aws_region
   AWS_ACCESS_KEY_ID=your_access_key
   AWS_SECRET_ACCESS_KEY=your_secret_key
   S3_BUCKET_NAME=your_bucket_name
   ```

4. Start the server:
   ```sh
   npm start
   ```

5. Open your browser and navigate to `http://localhost:3000`.
