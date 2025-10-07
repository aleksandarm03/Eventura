import React from 'react'
import Navbar from "../Components/Navbar"
import { Outlet } from 'react-router-dom';
import OrganizerDashboardContent from '../Components/OrganizerDashboardContent'

const OrganizatorDashboard = () => {
  return (
    <>
      <Navbar />
      <div style={{minHeight: '80vh'}}>
        <Outlet />
      </div>
    </>
  )
}

export default OrganizatorDashboard
