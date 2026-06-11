import axios from 'axios';

const baseURL = '/api'; // Force relative path for mobile compatibility

const client = axios.create({ baseURL, timeout: 60000 });

client.interceptors.response.use(
  (res) => res,
  (err) => {
    const message = err?.response?.data?.error || err?.response?.data?.message || err.message || 'Request failed';
    return Promise.reject(new Error(message));
  },
);

export default client;
