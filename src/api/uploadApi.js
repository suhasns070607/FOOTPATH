import imageCompression from 'browser-image-compression';
import exifr from 'exifr';
import apiClient, { USE_MOCK } from './client';

export const uploadApi = {
  async compressImage(file) {
    const options = {
      maxSizeMB: 0.8,
      maxWidthOrHeight: 1400,
      useWebWorker: true,
    };
    try {
      return await imageCompression(file, options);
    } catch {
      return file;
    }
  },

  async extractExifGps(file) {
    try {
      const gps = await exifr.gps(file);
      if (gps && Number.isFinite(gps.latitude) && Number.isFinite(gps.longitude)) {
        return {
          lat: Number(gps.latitude.toFixed(6)),
          lng: Number(gps.longitude.toFixed(6)),
        };
      }
      return null;
    } catch {
      return null;
    }
  },

  async readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  },

  async uploadPhoto(file) {
    if (!USE_MOCK) {
      const formData = new FormData();
      formData.append('photo', file);
      const { data } = await apiClient.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data;
    }
    const compressed = await this.compressImage(file);
    const previewUrl = await this.readFileAsDataUrl(compressed);
    return {
      file: compressed,
      previewUrl,
    };
  },
};
