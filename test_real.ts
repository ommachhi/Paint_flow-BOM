import axios from 'axios';
import fs from 'fs';

async function test() {
  try {
    const aiUrl = 'http://localhost:5000/api/scanner';
    const resSession = await axios.post(`${aiUrl}/session`);
    const sessionId = resSession.data.data.sessionId;
    console.log('Session ID:', sessionId);

    const imageBuffer = fs.readFileSync('./frontend/public/vite.svg');
    const formData = new FormData();
    formData.append('image', new Blob([new Uint8Array(imageBuffer)]), 'scan.png');
    
    const response = await axios.post(`${aiUrl}/${sessionId}/upload`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    console.log('Upload Response:', response.data);
  } catch (err: any) {
    console.error(err.response?.data || err.message);
  }
}
test();
