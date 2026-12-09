import axios from "axios";

const api = axios.create({
  baseURL:  "http://10.0.0.139:5000",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

export default api;