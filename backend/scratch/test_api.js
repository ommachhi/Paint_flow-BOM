import axios from 'axios';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function testApi() {
  const filePath = path.join(__dirname, '..', 'uploads', 'final_products', 'paint_brush.png');
  const buffer = fs.readFileSync(filePath);
  const base64Data = buffer.toString('base64');
  
  try {
    console.log('Sending request to API...');
    const res = await axios.post('http://127.0.0.1:5000/api/scanner/recognize', {
      image: `data:image/png;base64,${base64Data}`
    });
    
    console.log('API Response status:', res.status);
    console.log('Matches returned:', JSON.stringify(res.data.matches, null, 2));
  } catch (err) {
    console.error('API Error:', err.response?.data || err.message);
  }
}

testApi();
