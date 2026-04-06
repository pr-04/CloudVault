import express from 'express';
import multer from 'multer';
import dotenv from 'dotenv';
import cors from 'cors';
import { S3Client, PutObjectCommand, ListObjectsV2Command, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.static('public'));

const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    // These default mock values are just placeholders if .env is not setup, 
    // it will fail when trying to connect to real AWS APIs though.
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || 'mock',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'mock'
  }
});

const upload = multer({ storage: multer.memoryStorage() });

app.post('/api/upload', upload.single('photo'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const folderName = req.body.folder ? (req.body.folder.endsWith('/') ? req.body.folder : req.body.folder + '/') : '';
    const uniqueFilename = `${folderName}${Date.now()}-${req.file.originalname}`;
    
    const command = new PutObjectCommand({
      Bucket: process.env.S3_BUCKET_NAME,
      Key: uniqueFilename,
      Body: req.file.buffer,
      ContentType: req.file.mimetype,
    });

    await s3Client.send(command);
    res.status(200).json({ message: 'Upload successful', filename: uniqueFilename, folder: folderName });
  } catch (error) {
    console.error('Error uploading to S3:', error);
    res.status(500).json({ error: 'Failed to upload image', details: error.message });
  }
});

app.get('/api/images', async (req, res) => {
  try {
    const prefix = req.query.folder ? (req.query.folder.endsWith('/') ? req.query.folder : req.query.folder + '/') : '';

    const command = new ListObjectsV2Command({
      Bucket: process.env.S3_BUCKET_NAME,
      Prefix: prefix,
      Delimiter: '/'
    });

    const data = await s3Client.send(command);
    
    // Extract subfolders
    const folders = data.CommonPrefixes ? data.CommonPrefixes.map(p => p.Prefix) : [];
    
    let images = [];
    if (data.Contents) {
      const imageUrls = await Promise.all(
        // Filter out the folder construct object itself if present
        data.Contents.filter(item => item.Key !== prefix).map(async (item) => {
          const getObjectParams = {
            Bucket: process.env.S3_BUCKET_NAME,
            Key: item.Key
          };
          const getObjectCommand = new GetObjectCommand(getObjectParams);
          // Set a long expiry so the client can display it longer without reloading
          const url = await getSignedUrl(s3Client, getObjectCommand, { expiresIn: 3600 });
          return {
            key: item.Key,
            url: url,
            lastModified: item.LastModified
          };
        })
      );

      // Sort newest first
      imageUrls.sort((a, b) => new Date(b.lastModified) - new Date(a.lastModified));
      images = imageUrls;
    }

    res.status(200).json({ folders, images });
  } catch (error) {
    console.error('Error listing objects from S3:', error);
    res.status(500).json({ error: 'Failed to retrieve images', details: error.message });
  }
});

app.delete('/api/images', async (req, res) => {
  try {
    const key = req.query.key;
    if (!key) {
      return res.status(400).json({ error: 'Image key is required' });
    }

    const command = new DeleteObjectCommand({
      Bucket: process.env.S3_BUCKET_NAME,
      Key: key
    });

    await s3Client.send(command);
    res.status(200).json({ message: 'Image deleted successfully' });
  } catch (error) {
    console.error('Error deleting image from S3:', error);
    res.status(500).json({ error: 'Failed to delete image', details: error.message });
  }
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
  if(!process.env.S3_BUCKET_NAME) {
    console.warn("⚠️  WARNING: S3_BUCKET_NAME is not set in .env! AWS interactions will likely fail.");
  }
});
