import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import BottomNav from '../components/layout/BottomNav';

const MainLayout: React.FC = () => {
  return (
    <div className="flex flex-col min-h-screen bg-light-bg dark:bg-dark-bg transition-colors duration-500">
      <Navbar />
      
      {/* 
          Padding superior para compensar el Navbar fijo. 
          pt-24 (~96px) para el estado inicial del Nav.
      */}
      <main className="flex-grow pt-20 md:pt-28">
        <Outlet />
      </main>
      
      <div className="hidden md:block">
        <Footer />
      </div>

      <div className="md:hidden">
        <BottomNav />
      </div>
    </div>
  );
};

export default MainLayout;
