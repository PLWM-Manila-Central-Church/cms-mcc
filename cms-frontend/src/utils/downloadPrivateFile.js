import axiosInstance from '../api/axiosInstance';

const extensionByType = {
  'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp',
};

export default async function downloadPrivateFile(path, name) {
  const { data } = await axiosInstance.get(path, { responseType: 'blob' });
  const ext = extensionByType[data.type];
  const url = URL.createObjectURL(data);
  const link = document.createElement('a');
  link.href = url;
  link.download = ext ? `${name}.${ext}` : name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
