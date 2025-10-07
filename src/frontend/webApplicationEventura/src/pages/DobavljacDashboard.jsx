import React from 'react';
import { useTranslation } from "react-i18next";
import DobavljacDashboardContent from '../Components/DobavljacDashboardContent';

const DobavljaciDashboard = () => {
  const { t } = useTranslation();
  return (
    <div>
      <DobavljacDashboardContent />
    </div>
  );
};

export default DobavljaciDashboard;