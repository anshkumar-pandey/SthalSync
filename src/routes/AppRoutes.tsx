import { Navigate, Route, Routes } from 'react-router-dom';
import { ExplorePage } from '@/pages/ExplorePage';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<ExplorePage initialSection="explore" />} />
      <Route path="/explore" element={<ExplorePage initialSection="explore" />} />
      <Route path="/saved" element={<ExplorePage initialSection="saved" />} />
      <Route path="/routes" element={<ExplorePage initialSection="routes" />} />
      <Route path="/permits" element={<ExplorePage initialSection="permits" />} />
      <Route path="*" element={<Navigate to="/explore" replace />} />
    </Routes>
  );
}
