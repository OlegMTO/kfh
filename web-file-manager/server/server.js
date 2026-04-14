const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const QRCode = require('qrcode');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use(express.static(path.join(__dirname, '../client')));

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueId = uuidv4();
    const ext = path.extname(file.originalname);
    cb(null, `${uniqueId}${ext}`);
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB limit
  fileFilter: (req, file, cb) => {
    // Allow common file types
    const allowedExtensions = /\.(jpeg|jpg|png|gif|mp4|avi|mov|wmv|pdf|doc|docx|xls|xlsx|txt|zip)$/i;
    const extname = allowedExtensions.test(file.originalname);
    
    if (extname) {
      return cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  }
});

// In-memory storage for file metadata (in production, use a database)
const fileMetadata = new Map();

// Upload files
app.post('/api/upload', upload.array('files', 50), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded' });
    }

    const uploadedFiles = req.files.map(file => {
      const fileId = uuidv4();
      const metadata = {
        id: fileId,
        originalName: file.originalname,
        filename: file.filename,
        mimetype: file.mimetype,
        size: file.size,
        uploadedAt: new Date().toISOString(),
        downloadCount: 0
      };
      
      fileMetadata.set(fileId, metadata);
      
      return {
        id: fileId,
        name: file.originalname,
        size: file.size,
        mimetype: file.mimetype,
        url: `/api/files/${fileId}`,
        thumbnail: file.mimetype.startsWith('image/') ? `/api/files/${fileId}/thumbnail` : null
      };
    });

    res.json({ 
      success: true, 
      files: uploadedFiles,
      message: `${uploadedFiles.length} file(s) uploaded successfully`
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Upload failed', details: error.message });
  }
});

// Get all files
app.get('/api/files', (req, res) => {
  const files = Array.from(fileMetadata.values()).map(meta => ({
    id: meta.id,
    name: meta.originalName,
    size: meta.size,
    mimetype: meta.mimetype,
    uploadedAt: meta.uploadedAt,
    downloadCount: meta.downloadCount,
    url: `/api/files/${meta.id}`,
    thumbnail: meta.mimetype.startsWith('image/') ? `/api/files/${meta.id}/thumbnail` : null
  }));
  
  res.json(files);
});

// Download/access a specific file
app.get('/api/files/:id', (req, res) => {
  const metadata = fileMetadata.get(req.params.id);
  
  if (!metadata) {
    return res.status(404).json({ error: 'File not found' });
  }

  const filePath = path.join(__dirname, 'uploads', metadata.filename);
  
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'File not found on disk' });
  }

  metadata.downloadCount++;
  
  res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(metadata.originalName)}"`);
  res.setHeader('Content-Type', metadata.mimetype);
  res.setHeader('Content-Length', metadata.size);
  
  res.sendFile(filePath);
});

// Get file info
app.get('/api/files/:id/info', (req, res) => {
  const metadata = fileMetadata.get(req.params.id);
  
  if (!metadata) {
    return res.status(404).json({ error: 'File not found' });
  }

  res.json({
    id: metadata.id,
    name: metadata.originalName,
    size: metadata.size,
    mimetype: metadata.mimetype,
    uploadedAt: metadata.uploadedAt,
    downloadCount: metadata.downloadCount
  });
});

// Generate QR code for a file
app.get('/api/qr/:id', async (req, res) => {
  const metadata = fileMetadata.get(req.params.id);
  
  if (!metadata) {
    return res.status(404).json({ error: 'File not found' });
  }

  try {
    const baseUrl = req.protocol + '://' + req.get('host');
    const fileUrl = `${baseUrl}/api/files/${metadata.id}`;
    
    const qrCodeDataUri = await QRCode.toDataURL(fileUrl, {
      width: 300,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#ffffff'
      }
    });

    res.json({
      success: true,
      qrCode: qrCodeDataUri,
      fileUrl: fileUrl,
      fileName: metadata.originalName
    });
  } catch (error) {
    console.error('QR generation error:', error);
    res.status(500).json({ error: 'Failed to generate QR code' });
  }
});

// Delete a file
app.delete('/api/files/:id', (req, res) => {
  const metadata = fileMetadata.get(req.params.id);
  
  if (!metadata) {
    return res.status(404).json({ error: 'File not found' });
  }

  const filePath = path.join(__dirname, 'uploads', metadata.filename);
  
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
  
  fileMetadata.delete(req.params.id);
  
  res.json({ success: true, message: 'File deleted successfully' });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📱 Access from other devices using your IP address`);
});
