
import React from 'react';
import { useAuth } from '../context/AuthContext';

const Profile: React.FC = () => {
  const { employee } = useAuth();

  if (!employee) {
    return <p>Employee information not available.</p>;
  }

  return (
    <div>
      <h1>Employee Profile</h1>

      <p><strong>Employee ID:</strong> {employee.employeeId}</p>
      <p><strong>Name:</strong> {employee.name}</p>
      <p><strong>Email:</strong> {employee.email}</p>
      <p><strong>Department:</strong> {employee.department}</p>
      <p><strong>Position:</strong> {employee.position}</p>
    </div>
  );
};

export default Profile;
