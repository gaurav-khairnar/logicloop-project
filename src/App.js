import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import './App.css';
import Login from './pages/Login';  
import Signup from './pages/Signup';  
import ProblemList from './pages/ProblemList';
import ProblemPage from './pages/ProblemPage';
import ProfilePlaceholder from './pages/ProfilePlaceholder';
import ActivityPlaceholder from './pages/ActivityPlaceholder';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import RequireAuth from './components/RequireAuth';

function App() {
  return (
    <Router>
      <Navbar />
      <div className="app">
       
        <Routes>
       
          <Route path="/" element={<Home />} />
          
         
          <Route path="/login" element={<Login />} />
          
         
          <Route path="/signup" element={<Signup />} />

          <Route
            path="/problems"
            element={
              <RequireAuth>
                <ProblemList />
              </RequireAuth>
            }
          /> 

          <Route
            path="/problem/:id"
            element={
              <RequireAuth>
                <ProblemPage />
              </RequireAuth>
            }
          />
          {/* These routes are intentionally lightweight placeholders for future authenticated pages. */}
          <Route
            path="/profile"
            element={
              <RequireAuth>
                <ProfilePlaceholder />
              </RequireAuth>
            }
          />
          <Route
            path="/activity"
            element={
              <RequireAuth>
                <ActivityPlaceholder />
              </RequireAuth>
            }
          />
        </Routes>
      </div>
      <Footer />
    </Router>
  );
};

export default App;
