import axios from 'axios';
import fs from 'fs';

async function test() {
  try {
    const aiUrl = 'http://127.0.0.1:8000';
    const imageBuffer = Buffer.from('hello');
    const formData = new FormData();
    formData.append('file', new Blob([new Uint8Array(imageBuffer)]), 'scan.png');
    
    const response = await axios.post(`${aiUrl}/scanner/scan-barcode`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 10000,
    });
    console.log(response.data);
  } catch (err: any) {
    console.error(err.message);
  }
}
test();
