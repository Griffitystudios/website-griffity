  import Footer from '@/components/footer';
import Nav from '@/components/nav/Nav';
import { navConfig } from '@/config/nav';
import React from 'react';

const NotFound = () => {
  return (
<div className="flex flex-col justify-end items-center h-screen text-center">
   <Nav {...navConfig} />

  <img src="/images/not-found.png" alt="404 Not Found" className="w-full max-w-lg mb-4" />
  <h1 className="text-4xl font-bold">404 - Page Not Found</h1>
  <p className="mt-2">The page you are looking for does not exist.</p>
  <Footer/>
</div>
  );
};

export default NotFound;