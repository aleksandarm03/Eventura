import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { authService } from '../services/authService';
import { ratingService } from '../services/ratingService';
import tuzan from "../assets/tuzan.png";
import ravnodusan from "../assets/ravnodusan.png";
import srecan from "../assets/srecan.png";

export default function ResourceSidebar({ resources, onAdd, onSelect, selectedId, pendingPinId, onRequestPinLocation }) {
  const { t } = useTranslation();

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userId, setUserId] = useState(null);
  const [userRating, setUserRating] = useState(null);
  const [hasRated, setHasRated] = useState(false);
  const [averageRating, setAverageRating] = useState(0);
  const [totalRatings, setTotalRatings] = useState(0);
  const [ratingError, setRatingError] = useState("");

  useEffect(() => {
    const token = authService.getToken();
    if (token) {
      setIsLoggedIn(true);
      const decoded = authService.decodeToken(token);
      const uid = decoded?.id;
      setUserId(uid || null);
      if (uid) fetchUserRating(uid);
    } else {
      setIsLoggedIn(false);
      setUserId(null);
      setUserRating(null);
      setHasRated(false);
    }
    fetchAverageRating();
    fetchTotalRatings();
  }, []);

  const fetchUserRating = async (uid) => {
    setRatingError("");
    try {
      const { userRating, hasRated } = await ratingService.fetchUserRatingData(uid);
      setUserRating(userRating);
      setHasRated(hasRated);
    } catch (err) {
      setRatingError(err.message);
    }
  };

  const fetchAverageRating = async () => {
    try {
      const avg = await ratingService.fetchAverageRatingData();
      setAverageRating(avg);
    } catch {}
  };

  const fetchTotalRatings = async () => {
    try {
      const count = await ratingService.fetchTotalRatingsData();
      setTotalRatings(count);
    } catch {}
  };

  const handleRating = async (value) => {
    if (!ratingService.validateLoginForRating(isLoggedIn, userId)) {
      setRatingError(t('contact.rating.login_required'));
      return;
    }
    setRatingError("");
    try {
      const { userRating, hasRated } = await ratingService.handleRatingAction(userId, value, isLoggedIn);
      setUserRating(userRating);
      setHasRated(hasRated);
      fetchAverageRating();
      fetchTotalRatings();
    } catch (err) {
      setRatingError(err.message);
    }
  };

  const resetRating = async () => {
    setRatingError("");
    try {
      const { userRating, hasRated } = await ratingService.handleResetRating(userId, isLoggedIn);
      setUserRating(userRating);
      setHasRated(hasRated);
      fetchAverageRating();
      fetchTotalRatings();
    } catch (err) {
      setRatingError(err.message);
    }
  };

  const Star = ({ filled }) => (
    <span style={{ color: filled ? '#f6b817' : '#ddd', fontSize: 18, marginRight: 2 }}>★</span>
  );

  const renderStars = () => {
    const avg = Number(averageRating);
    const full = Math.floor(avg);
    const hasHalf = avg - full >= 0.5;
    const empty = 5 - full - (hasHalf ? 1 : 0);
    return (
      <>
        {Array.from({ length: full }).map((_, i) => <Star key={`s-full-${i}`} filled />)}
        {hasHalf && <span style={{ position: 'relative', display: 'inline-block', width: 16 }}>
          <span style={{ color: '#f6b817', position: 'absolute', overflow: 'hidden', width: 8 }}>★</span>
          <span style={{ color: '#ddd' }}>★</span>
        </span>}
        {Array.from({ length: empty }).map((_, i) => <Star key={`s-empty-${i}`} filled={false} />)}
      </>
    );
  };

  return (
    <div style={{ width: 340, background: '#fff', borderRadius: 14, boxShadow: '0 2px 12px #0001', padding: 24, marginRight: 24, height: 'fit-content', minHeight: 400 }}>
      <button
        onClick={onAdd}
        style={{ width: '100%', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 7, padding: '12px 0', marginBottom: 22, fontWeight: 600, fontSize: 17, cursor: 'pointer' }}
      >
        + Dodaj resurs
      </button>
      <h2 style={{ textAlign: 'center', marginBottom: 18, fontSize: 22 }}>Resursi</h2>
      {resources.length === 0 && <div style={{ color: '#888', textAlign: 'center' }}>Nema resursa</div>}
      <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
        {resources.map(res => {
          const isSelected = selectedId === res.id;
          const isPending = pendingPinId === res.id;
          return (
            <li
              key={res.id}
              style={{
                border: isSelected ? '2px solid #4f46e5' : isPending ? '2px dashed #f6b87b' : '1px solid #eee',
                borderRadius: 8,
                marginBottom: 12,
                padding: '12px 10px',
                background: isSelected ? '#f0f4ff' : isPending ? '#fff7ed' : '#fafbfc',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                position: 'relative',
                boxShadow: isPending ? '0 0 0 2px #f6b87b55' : undefined
              }}
            >
              {/* Ikonica */}
              <div style={{ width: 36, height: 36, borderRadius: 8, background: '#e0e7ff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }} onClick={() => onSelect(res.id)}>
                {res.iconUrl ? <img src={res.iconUrl} alt="ikona" style={{ width: 28, height: 28, objectFit: 'contain' }} /> : '📍'}
              </div>
              <div style={{ flex: 1 }} onClick={() => onSelect(res.id)}>
                <div style={{ fontWeight: 600, fontSize: 16 }}>{res.text || 'Bez naziva'}</div>
                <div style={{ fontSize: 13, color: '#666' }}>{res.tip || 'Tip: -'} | {res.status || 'Status: -'}</div>
              </div>
              <div>
                <button
                  onClick={e => { e.stopPropagation(); onRequestPinLocation(res.id); }}
                  style={{
                    background: res.position ? '#f6b87b' : '#4f46e5',
                    color: res.position ? '#7b4a00' : '#fff',
                    border: 'none',
                    borderRadius: 6,
                    padding: '4px 10px',
                    fontWeight: 500,
                    fontSize: 14,
                    cursor: 'pointer',
                    outline: isPending ? '2px solid #f6b87b' : undefined
                  }}
                >
                  {res.position ? 'Izmeni lokaciju' : 'Dodaj na mapu'}
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      <div style={{ borderTop: '1px solid #eee', marginTop: 18, paddingTop: 16 }}>
        <div style={{ fontWeight: 700, marginBottom: 6 }}>{t('contact.rating.title') || 'Oceni nas'}</div>
        <div style={{ color: '#666', fontSize: 13, marginBottom: 10 }}>{t('contact.rating.desc') || 'Kako vam se dopada Eventura?'}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          {renderStars()}
          <span style={{ fontSize: 13, color: '#555' }}>{averageRating}/5.0</span>
          <span style={{ fontSize: 12, color: '#888' }}>({totalRatings})</span>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, margin: '10px 0 6px' }}>
          {[{ val: 1, img: tuzan, label: t('contact.rating.not_satisfied') || 'Nije zadovoljno' }, { val: 3, img: ravnodusan, label: t('contact.rating.meh') || 'Okej' }, { val: 5, img: srecan, label: t('contact.rating.satisfied') || 'Zadovoljno' }].map(opt => (
            <button
              key={opt.val}
              onClick={() => !hasRated && handleRating(opt.val)}
              disabled={hasRated}
              style={{
                flex: 1,
                background: hasRated && userRating === opt.val ? '#e6f7ed' : '#f8f9fb',
                border: hasRated && userRating === opt.val ? '2px solid #22c55e' : '1px solid #e5e7eb',
                borderRadius: 10,
                padding: 8,
                cursor: hasRated ? 'default' : 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 6
              }}
              title={opt.label}
            >
              <img src={opt.img} alt="rating" style={{ width: 32, height: 32, objectFit: 'contain' }} />
              <span style={{ fontSize: 11, color: '#555', textAlign: 'center' }}>{opt.label}</span>
            </button>
          ))}
        </div>

        {hasRated && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 8 }}>
            <span style={{ color: '#16a34a', fontSize: 13 }}>{t('contact.rating.thanks') || 'Hvala na oceni!'}</span>
            <button onClick={resetRating} style={{ border: '1px solid #e5e7eb', background: '#fff', borderRadius: 8, padding: '6px 10px', fontSize: 12, cursor: 'pointer' }}>
              {t('contact.rating.reset_button') || 'Promeni ocenu'}
            </button>
          </div>
        )}

        {!!ratingError && (
          <div style={{ color: '#b91c1c', fontSize: 12, marginTop: 6 }}>{ratingError}</div>
        )}

        {!isLoggedIn && (
          <div style={{ color: '#6b7280', fontSize: 12, marginTop: 6 }}>
            {t('contact.rating.login_required') || 'Prijavite se da biste ocenili.'}
          </div>
        )}
      </div>
    </div>
  );
} 