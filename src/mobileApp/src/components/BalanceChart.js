import React from 'react';
import { View, Text, Dimensions } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../context/ThemeContext';

const { width } = Dimensions.get('window');

const BalanceChart = ({ transactions }) => {
    const { t } = useTranslation();
    const { theme } = useTheme();
    // Računanje podataka za grafikon
    const calculateChartData = () => {
        if (!transactions || transactions.length === 0) {
            return { points: [], maxBalance: 0, minBalance: 0 };
        }

        // Sortiranje transakcija po datumu
        const sortedTransactions = [...transactions].sort((a, b) => 
            new Date(a.createdAt) - new Date(b.createdAt)
        );

        let runningBalance = 0;
        const points = [];
        
        sortedTransactions.forEach((transaction, index) => {
            if (transaction.status === 'SUCCESS' && transaction.amount !== undefined && transaction.amount !== null) {
                runningBalance += Number(transaction.amount);
            }
            
            // Dodajemo tačku za svaku transakciju
            points.push({
                x: index,
                y: runningBalance,
                date: transaction.createdAt ? new Date(transaction.createdAt) : new Date(),
                amount: transaction.amount || 0
            });
        });

        const balances = points.map(p => p.y);
        const maxBalance = Math.max(...balances, 0);
        const minBalance = Math.min(...balances, 0);

        return { points, maxBalance, minBalance };
    };

    const { points, maxBalance, minBalance } = calculateChartData();

    if (points.length === 0) {
        return (
            <View style={{ 
                height: 150, 
                justifyContent: 'center', 
                alignItems: 'center',
                backgroundColor: 'rgba(255, 255, 255, 0.05)',
                borderRadius: 10,
                margin: 20
            }}>
                <Text style={{ color: theme.colors.textSecondary, opacity: 0.7 }}>
                    {t('balanceChart.noData')}
                </Text>
            </View>
        );
    }

    const chartHeight = 150;
    const chartWidth = width -30; 
    const balanceRange = maxBalance - minBalance;
    const scaleY = balanceRange > 0 ? (chartHeight - 20) / balanceRange : 1;
    
    // Dimenzije za grid koji staje u okvir
    const gridWidth = chartWidth -50; 
    const gridHeight = chartHeight - 10; 
    
    // Point spacing baziran na grid širini
    const pointSpacing = points.length > 1 ? gridWidth / (points.length - 1) : 0;

    // Generisanje SVG path za liniju
    const generatePath = () => {
        if (points.length === 0) return '';
        
        let path = `M 0 ${chartHeight - 20 - (points[0].y - minBalance) * scaleY}`;
        
        points.forEach((point, index) => {
            if (index === 0) return;
            const x = index * pointSpacing;
            const y = chartHeight - 20 - (point.y - minBalance) * scaleY;
            path += ` L ${x} ${y}`;
        });
        
        return path;
    };

    return (
        <View style={{ 
            backgroundColor: 'rgba(255, 255, 255, 0.05)',
            borderRadius: 10,
            margin: 20,
            padding: 20
        }}>
            <Text style={{ 
                color: theme.colors.text, 
                fontSize: 16, 
                fontWeight: 'bold', 
                marginBottom: 15,
                textAlign: 'center'
            }}>
                {t('balanceChart.title')}
            </Text>
            
            <View style={{ 
                height: chartHeight, 
                width: chartWidth,
                position: 'relative'
            }}>
                {/* Vrednosti Y ose */}
                {[0, 1, 2, 3, 4].map(i => {
                    const value = maxBalance - ((maxBalance - minBalance) / 4) * i;
                    return (
                        <Text
                            key={`y-axis-${i}`}
                            style={{
                                position: 'absolute',
                                left: 0,
                                top: (gridHeight / 4) * i -6, // -6 da centriramo tekst na liniju
                                color: theme.colors.textSecondary,
                                fontSize: 10,
                                opacity: 0.7,
                                backgroundColor: theme.colors.surface,
                                paddingHorizontal: 2,
                                borderRadius: 3,
                                zIndex: 20,
                            }}
                        >
                            {Math.round(value)}
                        </Text>
                    );
                })}
                {/* Grid linije */}
                <View style={{
                    position: 'absolute',
                    width: gridWidth,
                    height: gridHeight,
                    flexDirection: 'row',
                    justifyContent: 'space-between'
                }}>
                    {[0, 1, 2, 3, 4].map(i => (
                        <View key={`grid-vertical-${i}`} style={{
                            width: 1,
                            height: '100%',
                            backgroundColor: 'rgba(255, 255, 255, 0.1)'
                        }} />
                    ))}
                </View>
                
                {/* Horizontalne linije */}
                <View style={{
                    position: 'absolute',
                    width: gridWidth,
                    height: gridHeight,
                    justifyContent: 'space-between'
                }}>
                    {[0, 1, 2, 3, 4].map(i => (
                        <View key={`grid-horizontal-${i}`} style={{
                            height: 1,
                            width: '100%',
                            backgroundColor: 'rgba(255, 255, 255, 0.1)'
                        }} />
                    ))}
                </View>

                {/* Tačke na grafikonu */}
                {points.map((point, index) => {
                    const x = index * pointSpacing;
                    const y = (gridHeight) - (point.y - minBalance) * scaleY;
                    
                    return (
                        <View
                            key={`point-${point.date?.getTime() || index}`}
                            style={{
                                position: 'absolute',
                                left: x - 4,
                                top: y - 4,
                                width: 8,
                                height: 8,
                                borderRadius: 4,
                                backgroundColor: (point.amount || 0) >= 0 ? '#4CAF50' : '#F44336',
                                borderWidth: 0,
                                borderColor: theme.colors.border,
                                zIndex: 10 // Osigurava da su tačke iznad linija
                            }}
                        />
                    );
                })}

                {/* Linija između tačaka */}
                <View style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: 'transparent'
                }}>
                    {points.map((point, index) => {
                        if (index === 0) return null;
                        
                        const prevPoint = points[index - 1];
                        const prevX = (index - 1) * pointSpacing;
                        const prevY = (gridHeight) - (prevPoint.y - minBalance) * scaleY;
                        const x = index * pointSpacing;
                        const y = (gridHeight) - (point.y - minBalance) * scaleY;
                        
                        // Određivanje boje linije na osnovu smera
                        const lineColor = y <= prevY ? '#4CAF50' : '#F44336'; // Zelena za rast, crvena za pad
                        
                        return (
                            <View
                                key={`line-${index}-${prevPoint.date?.getTime() || index}`}
                                style={{
                                    position: 'absolute',
                                    left: prevX,
                                    top: prevY,
                                    width: Math.sqrt(Math.pow(x - prevX, 2) + Math.pow(y - prevY, 2)),
                                    height: 2,
                                    backgroundColor: lineColor,
                                    transform: [{
                                        rotate: `${Math.atan2(y - prevY, x - prevX)}rad`
                                    }],
                                    transformOrigin: '0 0'
                                }}
                            />
                        );
                    })}
                </View>

                {/* Labele ispod X ose */}
                <View style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: -18, // malo ispod grafikona
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    width: gridWidth,
                    alignSelf: 'center',
                }}>
                    {[0, Math.floor(points.length / 2), points.length - 1].map((index) => {
                    const point = points[index];
                    if (!point) return null;

                    const date = point.date;
                    const label = `${String(date.getDate()).padStart(2,'0')}/${String(date.getMonth()+1).padStart(2,'0')}`;

                    let x = index * pointSpacing;

                    // Pomeri poslednji datum ulevo ako je preblizu desnog ruba
                    if (index === points.length - 1 && x + 20 > gridWidth) {
                        x = gridWidth - 20;
                    }

                    return (
                        <Text
                            key={`label-${index}-${point.date?.getTime() || index}`}
                            style={{
                                position: 'absolute',
                                left: x,
                                bottom: 0, 
                                width: 40,
                                fontSize: 10,
                                color: theme.colors.textSecondary,
                                textAlign: 'center'
                            }}
                        >
                            {label}
                        </Text>
                    );
                })}
            </View>
                             
            </View>

            {/* Legenda */}
            <View style={{ 
                flexDirection: 'row', 
                justifyContent: 'space-between', 
                marginTop: 25 
            }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{ 
                        width: 12, 
                        height: 12, 
                        borderRadius: 6, 
                        backgroundColor: '#4CAF50',
                        marginRight: 5
                    }} />
                    <Text style={{ color: theme.colors.text, fontSize: 12 }}>{t('balanceChart.legend.positive')}</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{ 
                        width: 12, 
                        height: 12, 
                        borderRadius: 6, 
                        backgroundColor: '#F44336',
                        marginRight: 5
                    }} />
                    <Text style={{ color: theme.colors.text, fontSize: 12 }}>{t('balanceChart.legend.negative')}</Text>
                </View>
            </View>
        </View>
    );
};

export default BalanceChart; 