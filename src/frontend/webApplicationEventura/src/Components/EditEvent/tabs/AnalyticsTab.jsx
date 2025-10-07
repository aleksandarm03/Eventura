import React, { useState, useEffect, useMemo } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Line, Bar, Pie, Doughnut } from 'react-chartjs-2';
import { useTranslation } from "react-i18next";
import styles from '../styles/AnalyticsTab.module.css';
import config from '../../../config.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const AnalyticsTab = ({ eventData }) => {
  const { t } = useTranslation();
  // Računanje stvarnih podataka o prodaji karata iz eventData
  const ticketAnalytics = useMemo(() => {
    if (!eventData?.tipoviUlaznica) {
      return {
        totalRevenue: 0,
        totalSold: 0,
        totalCapacity: 0,
        revenueByType: {},
        salesByType: {}
      };
    }

    let totalRevenue = 0;
    let totalSold = 0;
    let totalCapacity = 0;
    const revenueByType = {};
    const salesByType = {};

    eventData.tipoviUlaznica.forEach(tip => {
      let tipSold = 0;
      let tipCapacity = 0;
      let tipPrice = 0;

      // Bundle karte
      if (tip.bundleKarta) {
        tipSold += tip.bundleKarta.brKupljenihKarata || 0;
        tipCapacity += tip.bundleKarta.kolicina || 0;
        tipPrice = tip.bundleKarta.cena || 0;
      }

      // Dnevne karte
      if (tip.dnevneKarte && tip.dnevneKarte.length > 0) {
        tip.dnevneKarte.forEach(dk => {
          tipSold += dk.brKupljenihKarata || 0;
          tipCapacity += dk.kolicina || 0;
          if (tipPrice === 0) tipPrice = dk.cena || 0;
        });
      }

      const tipRevenue = tipSold * tipPrice;
      totalRevenue += tipRevenue;
      totalSold += tipSold;
      totalCapacity += tipCapacity;

      revenueByType[tip.tip] = tipRevenue;
      salesByType[tip.tip] = {
        sold: tipSold,
        total: tipCapacity,
        price: tipPrice
      };
    });

    return {
      totalRevenue,
      totalSold,
      totalCapacity,
      revenueByType,
      salesByType
    };
  }, [eventData]);

  // Dinamički cilj prodaje - 80% od ukupne kapacitete
  const salesTarget = ticketAnalytics.totalCapacity * 0.8;
  const targetAchievement = salesTarget > 0 ? Math.min((ticketAnalytics.totalSold / salesTarget) * 100, 100) : 0;

  // Line chart data - prodaja kroz vreme (stvarni podaci)
  const [salesOverTimeData, setSalesOverTimeData] = useState({
    labels: [],
    datasets: [
      {
        label: t('edit-event.analytics.charts.sales-over-time.sold-tickets'),
        data: [],
        borderColor: '#4f46e5',
        backgroundColor: 'rgba(79, 70, 229, 0.1)',
        fill: true,
        tension: 0.4
      }
    ]
  });

  // State za navigaciju kroz podatke
  const [currentDataRange, setCurrentDataRange] = useState({
    startIndex: 0,
    visibleDays: 7 // Prikaži 6 dana da omogući navigaciju
  });

  // Bar chart data - prodaja po tipu karte (stvarni podaci)
  const salesByTypeData = {
    labels: Object.keys(ticketAnalytics.salesByType),
    datasets: [
      {
        label: t('edit-event.analytics.charts.sales-by-type.sold'),
        data: Object.values(ticketAnalytics.salesByType).map(data => data.sold),
        backgroundColor: [
          'rgba(34, 197, 94, 0.8)',
          'rgba(59, 130, 246, 0.8)',
          'rgba(168, 85, 247, 0.8)',
          'rgba(239, 68, 68, 0.8)',
          'rgba(245, 158, 11, 0.8)'
        ].slice(0, Object.keys(ticketAnalytics.salesByType).length),
        borderColor: [
          'rgb(34, 197, 94)',
          'rgb(59, 130, 246)',
          'rgb(168, 85, 247)',
          'rgb(239, 68, 68)',
          'rgb(245, 158, 11)'
        ].slice(0, Object.keys(ticketAnalytics.salesByType).length),
        borderWidth: 2
      },
      {
        label: t('edit-event.analytics.charts.sales-by-type.total'),
        data: Object.values(ticketAnalytics.salesByType).map(data => data.total),
        backgroundColor: [
          'rgba(34, 197, 94, 0.3)',
          'rgba(59, 130, 246, 0.3)',
          'rgba(168, 85, 247, 0.3)',
          'rgba(239, 68, 68, 0.3)',
          'rgba(245, 158, 11, 0.3)'
        ].slice(0, Object.keys(ticketAnalytics.salesByType).length),
        borderColor: [
          'rgb(34, 197, 94)',
          'rgb(59, 130, 246)',
          'rgb(168, 85, 247)',
          'rgb(239, 68, 68)',
          'rgb(245, 158, 11)'
        ].slice(0, Object.keys(ticketAnalytics.salesByType).length),
        borderWidth: 1
      }
    ]
  };

  // Pie chart data - demografija kupaca (stvarni podaci)
  const [demographicsData, setDemographicsData] = useState({
    labels: [
      t('edit-event.analytics.charts.demographics.age-18-25'),
      t('edit-event.analytics.charts.demographics.age-26-35'),
      t('edit-event.analytics.charts.demographics.age-36-45'),
      t('edit-event.analytics.charts.demographics.age-46-55'),
      t('edit-event.analytics.charts.demographics.age-55-plus')
    ],
    datasets: [
      {
        data: [0, 0, 0, 0, 0],
        backgroundColor: [
          '#ef4444',
          '#f97316',
          '#eab308',
          '#22c55e',
          '#3b82f6'
        ],
        borderWidth: 2,
        borderColor: '#fff'
      }
    ]
  });

  // Dohvati stvarne podatke o demografiji
  useEffect(() => {
    const fetchDemographics = async () => {
      if (!eventData?.id) return;
      
      try {
        const response = await fetch(`${config.API_BASE_URL}/Event/demographics/${eventData.id}`);
        if (response.ok) {
          const demographics = await response.json();
          
          const data = [
            demographics['18-25'] || 0,
            demographics['26-35'] || 0,
            demographics['36-45'] || 0,
            demographics['46-55'] || 0,
            demographics['55+'] || 0
          ];
          
          setDemographicsData(prev => ({
            ...prev,
            datasets: [
              {
                ...prev.datasets[0],
                data: data
              }
            ]
          }));
        }
      } catch (error) {
        console.error(t('edit-event.analytics.errors.demographics-fetch'), error);
      }
    };

    fetchDemographics();
  }, [eventData?.id, t]);

  // Dohvati stvarne podatke o prodaji po datumima
  useEffect(() => {
    const fetchSalesTimeline = async () => {
      if (!eventData?.id) return;
      
      try {
        const response = await fetch(`${config.API_BASE_URL}/Event/sales-timeline/${eventData.id}`);
        if (response.ok) {
          const timeline = await response.json();
          
          setSalesOverTimeData(prev => ({
            ...prev,
            labels: timeline.labels || [],
            datasets: [
              {
                ...prev.datasets[0],
                data: timeline.data || []
              }
            ]
          }));

          // Postavi početni range na poslednjih 7 dana
          const totalDays = (timeline.labels || []).length;
          if (totalDays > 0) {
            // Prikaži 6 dana, ali počni od poslednjih dana
            const visibleDays = 7;
            const initialStartIndex = Math.max(0, totalDays - visibleDays);
            
            setCurrentDataRange({
              startIndex: initialStartIndex,
              visibleDays: visibleDays
            });
          }
        }
      } catch (error) {
        console.error(t('edit-event.analytics.errors.sales-timeline-fetch'), error);
      }
    };

    fetchSalesTimeline();
  }, [eventData?.id, t]);



  // Funkcije za navigaciju kroz podatke
  const navigateData = (direction) => {
    const totalDays = salesOverTimeData.labels.length;
    const maxStartIndex = Math.max(0, totalDays - currentDataRange.visibleDays);
    
    
    if (direction === 'left') {
      setCurrentDataRange(prev => ({
        ...prev,
        startIndex: Math.max(0, prev.startIndex - 1)
      }));
    } else if (direction === 'right') {
      setCurrentDataRange(prev => ({
        ...prev,
        startIndex: Math.min(maxStartIndex, prev.startIndex + 1)
      }));
    }
  };

  const canNavigateLeft = currentDataRange.startIndex > 0;
  const canNavigateRight = currentDataRange.startIndex < Math.max(0, salesOverTimeData.labels.length - currentDataRange.visibleDays);
  

  // Pripremi podatke za prikaz na osnovu trenutnog range-a
  const visibleSalesData = {
    labels: salesOverTimeData.labels.slice(
      currentDataRange.startIndex, 
      currentDataRange.startIndex + currentDataRange.visibleDays
    ),
    datasets: [
      {
        ...salesOverTimeData.datasets[0],
        data: salesOverTimeData.datasets[0].data.slice(
          currentDataRange.startIndex, 
          currentDataRange.startIndex + currentDataRange.visibleDays
        )
      }
    ]
  };

  // Opcije za line chart (prodaja kroz vreme)
  const lineChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
      },
    },
    scales: {
      x: {
        display: true,
        title: {
          display: true,
          text: t('edit-event.analytics.charts.sales-over-time.x-axis-label')
        }
      },
      y: {
        display: true,
        title: {
          display: true,
          text: t('edit-event.analytics.charts.sales-over-time.y-axis-label')
        }
      }
    }
  };

  // Opcije za bar chart (prodaja po tipu karte)
  const barChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
      },
    },
    scales: {
      x: {
        display: true,
        title: {
          display: true,
          text: t('edit-event.analytics.charts.sales-by-type.x-axis-label')
        }
      },
      y: {
        display: true,
        title: {
          display: true,
          text: t('edit-event.analytics.charts.sales-by-type.y-axis-label')
        }
      }
    }
  };

  // Opcije za pie chart (demografija) - bez x/y osa
  const pieChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right',
        labels: {
          usePointStyle: true,
          padding: 20
        }
      },
      tooltip: {
        callbacks: {
          label: function(context) {
            const label = context.label || '';
            const value = context.parsed;
            const total = context.dataset.data.reduce((a, b) => a + b, 0);
            const percentage = ((value / total) * 100).toFixed(1);
            return `${label}: ${value} (${percentage}%)`;
          }
        }
      }
    }
  };







  // Ako nema podataka o događaju
  if (!eventData) {
    return (
      <div className={styles.analyticsContainer}>
        <div className={styles.headerSection}>
          <h1 className={styles.headerTitle}>{t('edit-event.analytics.header.title')}</h1>
          <p className={styles.headerSubtitle}>
            {t('edit-event.analytics.header.loading')}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.analyticsContainer}>
      {/* Header Section */}
      <div className={styles.headerSection}>
        <h1 className={styles.headerTitle}>{t('edit-event.analytics.header.title')}</h1>
        <p className={styles.headerSubtitle}>
          {t('edit-event.analytics.header.subtitle')}
        </p>
      </div>

      {/* Dashboard Metrics */}
      <div className={styles.metricsGrid}>
        <div className={styles.metricCard}>
          <h3 className={styles.metricTitle}>{t('edit-event.analytics.metrics.total-revenue')}</h3>
          <div className={styles.metricValue}>
            {ticketAnalytics.totalRevenue.toLocaleString()} RSD
          </div>
          <div className={styles.metricSubtitle}>
            {t('edit-event.analytics.metrics.from-sold-tickets', { count: ticketAnalytics.totalSold })}
          </div>
        </div>

        {Object.entries(ticketAnalytics.revenueByType).slice(0, 3).map(([tip, revenue]) => (
          <div key={tip} className={styles.metricCard}>
            <h3 className={styles.metricTitle}>{t('edit-event.analytics.metrics.revenue-by-type', { type: tip })}</h3>
            <div className={styles.metricValue}>
              {revenue.toLocaleString()} RSD
            </div>
            <div className={styles.metricSubtitle}>
              {t('edit-event.analytics.metrics.tickets-sold-of-total', { 
                sold: ticketAnalytics.salesByType[tip].sold, 
                total: ticketAnalytics.salesByType[tip].total 
              })}
            </div>
          </div>
        ))}

        <div className={styles.metricCard}>
          <h3 className={styles.metricTitle}>{t('edit-event.analytics.metrics.achieved-goal')}</h3>
          <div className={styles.metricValue}>
            {targetAchievement.toFixed(1)}%
          </div>
          <div className={styles.metricSubtitle}>
            {t('edit-event.analytics.metrics.sold-of-target', { 
              sold: ticketAnalytics.totalSold, 
              target: Math.round(salesTarget) 
            })}
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className={styles.chartsGrid}>
        {/* Line Chart - Prodaja kroz vreme - Full Width */}
        <div className={styles.fullWidthChart}>
          <div className={styles.chartHeader}>
            <h3 className={styles.chartTitle}>{t('edit-event.analytics.charts.sales-over-time.title')}</h3>
            <div className={styles.navigationControls}>
              <button 
                className={`${styles.navButton} ${!canNavigateLeft ? styles.navButtonDisabled : ''}`}
                onClick={() => navigateData('left')}
                disabled={!canNavigateLeft}
                title={t('edit-event.analytics.charts.sales-over-time.previous-days')}
              >
                ←
              </button>
              <span className={styles.rangeInfo}>
                {t('edit-event.analytics.charts.sales-over-time.showing-days', { 
                  start: currentDataRange.startIndex + 1, 
                  end: Math.min(currentDataRange.startIndex + currentDataRange.visibleDays, salesOverTimeData.labels.length),
                  total: salesOverTimeData.labels.length
                })}
              </span>
              <button 
                className={`${styles.navButton} ${!canNavigateRight ? styles.navButtonDisabled : ''}`}
                onClick={() => navigateData('right')}
                disabled={!canNavigateRight}
                title={t('edit-event.analytics.charts.sales-over-time.next-days')}
              >
                →
              </button>
            </div>
          </div>
          <div className={styles.fullWidthChartContainer}>
            <Line data={visibleSalesData} options={lineChartOptions} />
          </div>
        </div>

        {/* Two Column Charts - Bar Chart and Pie Chart */}
        <div className={styles.twoColumnCharts}>
          {/* Bar Chart - Prodaja po tipu karte */}
          <div className={styles.chartCard}>
            <h3 className={styles.chartTitle}>{t('edit-event.analytics.charts.sales-by-type.title')}</h3>
            <div className={styles.chartContainer}>
              <Bar data={salesByTypeData} options={barChartOptions} />
            </div>
          </div>

          {/* Pie Chart - Demografija kupaca */}
          <div className={styles.chartCard}>
            <h3 className={styles.chartTitle}>{t('edit-event.analytics.charts.demographics.title')}</h3>
            <div className={styles.chartContainer}>
              <Pie data={demographicsData} options={pieChartOptions} />
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default AnalyticsTab; 