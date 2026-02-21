import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const Signup = () => {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const res = await fetch("http://localhost:5000/api/auth/signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await res.json();

      if (res.ok) {
        alert("Signup Successful 🎉");
        navigate("/login");
      } else {
        alert(data.message || "Signup failed");
      }
    } catch (error) {
      console.error(error);
      alert("Server error");
    }
  };

  return (
    <div className='auth-container'>
      <div className='auth-card signup-card'>
        <h2 className='auth-title'>Join LogicLoop</h2>
        <p className='auth-subtitle'>
          Start your coding journey with LogicLoop...
        </p>

        <form className='auth-form' onSubmit={handleSubmit}>
          <div className='input-group'>
            <label>Name</label>
            <input
              type="text"
              placeholder='Enter your name'
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className='input-group'>
            <label>Email</label>
            <input
              type="email"
              placeholder='Enter your email'
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className='input-group'>
            <label>Password</label>
            <input
              type="password"
              placeholder='Enter your password'
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" className='auth-btn'>
            Create Account
          </button>
        </form>

        <p className='auth-footer'>
          Already have an account?{" "}
          <span
            style={{ cursor: "pointer", color: "#00E5FF" }}
            onClick={() => navigate("/login")}
          >
            Login here
          </span>
        </p>
      </div>
    </div>
  );
};

export default Signup;
