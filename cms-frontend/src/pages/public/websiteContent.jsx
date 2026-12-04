import { createContext, useContext } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Outlet } from 'react-router-dom';

const WebsiteContent = createContext({});
export const websiteContentQuery = ['website-content-published'];

export function WebsiteContentProvider() {
  const { data } = useQuery({
    queryKey: websiteContentQuery,
    queryFn: async ({ signal }) => {
      const prefix = (process.env.REACT_APP_API_URL || '/api').replace(/\/+$/, '');
      const response = await fetch(`${prefix}/public/content`, { signal });
      if (!response.ok) throw new Error('Website content could not be loaded.');
      return (await response.json()).data;
    },
  });
  return <WebsiteContent.Provider value={data || {}}><Outlet /></WebsiteContent.Provider>;
}

export function useWebsiteContent(field, fallback) {
  return useContext(WebsiteContent)[field] ?? fallback;
}

export function PublicCopy({ field, children }) {
  return useWebsiteContent(field, children);
}
