import React from 'react'
import './NavbarFooter.css'

const Footer = () => {
  return (
    <footer className='footer'>
        <div className='footer-content'>
            <div className='footer-section'>
                <h3>LogicLoop</h3>
                <p>Master DSA with interactive challenges.</p>
                <div className='footer-links'>
                    <a href="#">About</a>
                    <a href="#">Privacy Policy</a>
                    <a href="#">Contact</a>
                </div>
            </div>
            <div className='footer-bottom'>
                &copy; 2026 LogicLoop. All rights reserved.
            </div>
         </div>
    </footer>
    
  );
};

export default Footer;