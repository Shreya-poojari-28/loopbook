import { useState } from 'react';
import { RouterProvider } from 'react-router/dom';
import { createAppRouter } from '@/routes/router.jsx';

export default function App() {
  const [router] = useState(createAppRouter);
  return <RouterProvider router={router} />;
}
