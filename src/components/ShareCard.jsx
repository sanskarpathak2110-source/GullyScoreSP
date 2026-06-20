import React, { useRef, useState, useEffect } from 'react';
import { analyzeBestPerformers } from '../utils/cricketEngine';

export default function ShareCard({ match, isOpen, onClose }) {
  const canvasRef = useRef(null);
  const [imageSrc, setImageSrc] = useState('');

  useEffect(() => {
    if (isOpen && match && canvasRef.current) {
      drawShareCard();
    }
  }, [isOpen, match]);

  if (!isOpen || !match) return null;

  const drawShareCard = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    // Set Dimensions (perfect size for mobile portrait sharing like WhatsApp/Instagram Stories)
    canvas.width = 600;
    canvas.height = 800;

    // Helper to draw rounded rectangle safely
    const drawRoundRect = (x, y, width, height, radius, fillStyle, strokeStyle = null) => {
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + width - radius, y);
      ctx.arcTo(x + width, y, x + width, y + radius, radius);
      ctx.lineTo(x + width, y + height - radius);
      ctx.arcTo(x + width, y + height, x + width - radius, y + height, radius);
      ctx.lineTo(x + radius, y + height);
      ctx.arcTo(x, y + height, x, y + height - radius, radius);
      ctx.lineTo(x, y + radius);
      ctx.arcTo(x, y, x + radius, y, radius);
      ctx.closePath();
      if (fillStyle) {
        ctx.fillStyle = fillStyle;
        ctx.fill();
      }
      if (strokeStyle) {
        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    };

    // 1. Draw Gradient Background
    ctx.beginPath();
    const grad = ctx.createLinearGradient(0, 0, 0, 800);
    grad.addColorStop(0, '#070913');
    grad.addColorStop(0.5, '#0d1426');
    grad.addColorStop(1, '#05060e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 600, 800);

    // Subtle Neon Accent Glows
    ctx.shadowBlur = 40;
    ctx.shadowColor = '#1a8cff';
    ctx.fillStyle = 'rgba(26, 140, 255, 0.03)';
    ctx.beginPath();
    ctx.arc(0, 0, 200, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowColor = '#e63946';
    ctx.fillStyle = 'rgba(230, 57, 70, 0.03)';
    ctx.beginPath();
    ctx.arc(600, 800, 250, 0, Math.PI * 2);
    ctx.fill();

    // Reset shadow
    ctx.shadowBlur = 0;

    // Draw card border outline
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 590, 790);

    // 2. Logo / Header - Draw the logo image asynchronously
    const logoImg = new Image();
    logoImg.src = '/logo.png';
    
    const drawTextElements = () => {
      // Reset textAlign
      ctx.textAlign = 'left';

      // Title Date
      ctx.fillStyle = '#64748b';
      ctx.font = '600 16px Plus Jakarta Sans, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(match.date, 550, 75);
      ctx.textAlign = 'left';

      // Decorative Line
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(50, 115);
      ctx.lineTo(550, 115);
      ctx.stroke();

      // 3. Teams Comparison Title
      ctx.fillStyle = '#94a3b8';
      ctx.font = '800 14px Plus Jakarta Sans, sans-serif';
      ctx.fillText('MATCH SUMMARY', 50, 145);

      // 4. Scorecard Displays
      const inn1 = match.innings[0];
      const inn2 = match.innings[1];

      // Determine who bat first vs second
      const isTeamAWonToss = match.toss.wonBy === match.teamA.id;
      const isTeamABattedFirst = (isTeamAWonToss && match.toss.choice === 'bat') || 
                                  (!isTeamAWonToss && match.toss.choice === 'bowl');

      const firstBatTeam = isTeamABattedFirst ? match.teamA.name : match.teamB.name;
      const firstBatScore = inn1 ? `${inn1.runs}/${inn1.wickets}` : '0/0';
      const firstBatOvers = inn1 ? `(${inn1.overs} Overs)` : '(0 Overs)';

      const secondBatTeam = isTeamABattedFirst ? match.teamB.name : match.teamA.name;
      const secondBatScore = inn2 ? `${inn2.runs}/${inn2.wickets}` : '0/0';
      const secondBatOvers = inn2 ? `(${inn2.overs} Overs)` : '(0 Overs)';

      // Team 1 Card
      drawRoundRect(50, 165, 500, 100, 12, 'rgba(30, 41, 74, 0.45)', 'rgba(255, 255, 255, 0.04)');

      ctx.fillStyle = '#94a3b8';
      ctx.font = '800 13px Plus Jakarta Sans, sans-serif';
      ctx.fillText('1ST INNINGS', 70, 195);
      
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 24px Outfit, Plus Jakarta Sans, sans-serif';
      ctx.fillText(firstBatTeam, 70, 235);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#1a8cff';
      ctx.font = '900 28px Outfit, Plus Jakarta Sans, sans-serif';
      ctx.fillText(firstBatScore, 530, 220);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 14px Plus Jakarta Sans, sans-serif';
      ctx.fillText(firstBatOvers, 530, 245);
      ctx.textAlign = 'left';

      // Team 2 Card
      drawRoundRect(50, 285, 500, 100, 12, 'rgba(30, 41, 74, 0.45)', 'rgba(255, 255, 255, 0.04)');

      ctx.fillStyle = '#94a3b8';
      ctx.font = '800 13px Plus Jakarta Sans, sans-serif';
      ctx.fillText('2ND INNINGS', 70, 315);

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 24px Outfit, Plus Jakarta Sans, sans-serif';
      ctx.fillText(secondBatTeam, 70, 355);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffb700';
      ctx.font = '900 28px Outfit, Plus Jakarta Sans, sans-serif';
      ctx.fillText(secondBatScore, 530, 340);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 14px Plus Jakarta Sans, sans-serif';
      ctx.fillText(secondBatOvers, 530, 365);
      ctx.textAlign = 'left';

      // 5. Result Banner
      drawRoundRect(50, 410, 500, 60, 30, 'rgba(255, 183, 0, 0.06)', 'rgba(255, 183, 0, 0.15)');

      ctx.fillStyle = '#ffb700';
      ctx.font = '800 20px Outfit, Plus Jakarta Sans, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(match.result ? match.result.text.toUpperCase() : 'MATCH COMPLETED', 300, 447);
      ctx.textAlign = 'left';

      // 6. Top Performers Title
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 20px Outfit, Plus Jakarta Sans, sans-serif';
      ctx.fillText('TOP PERFORMERS', 50, 510);

      // Extract Top Batsman & Bowler using rules engine
      const allTeams = JSON.parse(localStorage.getItem('gullyscore_teams') || '[]');
      const { bestBatsman, bestBowler } = analyzeBestPerformers(match, allTeams);

      const topBatName = bestBatsman ? bestBatsman.name : 'N/A';
      const topBatRuns = bestBatsman ? `${bestBatsman.runs} (${bestBatsman.balls})` : '0 (0)';
      
      const topBowlName = bestBowler ? bestBowler.name : 'N/A';
      const topBowlStats = bestBowler ? `${bestBowler.wickets} Wkts / ${bestBowler.runsConceded} Runs` : '0 Wkts / 0 Runs';

      // Draw Batsman Box
      drawRoundRect(50, 535, 235, 120, 12, 'rgba(30, 41, 74, 0.45)', 'rgba(255, 255, 255, 0.04)');

      ctx.fillStyle = '#ffb700';
      ctx.font = '800 12px Plus Jakarta Sans, sans-serif';
      ctx.fillText('BEST BATSMAN', 70, 565);

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 16px Plus Jakarta Sans, sans-serif';
      ctx.fillText(topBatName.length > 20 ? topBatName.substring(0, 18) + '..' : topBatName, 70, 600);

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 22px Outfit, Plus Jakarta Sans, sans-serif';
      ctx.fillText(topBatRuns, 70, 635);

      // Draw Bowler Box
      drawRoundRect(315, 535, 235, 120, 12, 'rgba(30, 41, 74, 0.45)', 'rgba(255, 255, 255, 0.04)');

      ctx.fillStyle = '#1a8cff';
      ctx.font = '800 12px Plus Jakarta Sans, sans-serif';
      ctx.fillText('BEST BOWLER', 335, 565);

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 16px Plus Jakarta Sans, sans-serif';
      ctx.fillText(topBowlName.length > 20 ? topBowlName.substring(0, 18) + '..' : topBowlName, 335, 600);

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 18px Outfit, Plus Jakarta Sans, sans-serif';
      ctx.fillText(topBowlStats, 335, 635);

      // Footer info
      ctx.fillStyle = '#64748b';
      ctx.font = '600 13px Plus Jakarta Sans, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Scored and shared using GullyScore App', 300, 725);
      
      // GullyScore tagline
      ctx.fillStyle = '#1a8cff';
      ctx.font = '800 14px Outfit, Plus Jakarta Sans, sans-serif';
      ctx.fillText('Casual Cricket, Professional Scoring.', 300, 750);
      ctx.textAlign = 'left';

      // Convert Canvas to Image URL
      setImageSrc(canvas.toDataURL('image/png'));
    };

    logoImg.onload = () => {
      // Draw Logo Symbol as a square (draw the full emblem image directly)
      ctx.drawImage(logoImg, 50, 40, 55, 55);

      // Draw brand text next to the square symbol
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 28px Outfit, Plus Jakarta Sans, sans-serif';
      ctx.fillText('Gully', 115, 78);
      ctx.fillStyle = '#1a8cff';
      ctx.fillText('Score', 185, 78);

      drawTextElements();
    };

    logoImg.onerror = () => {
      // Fallback text logo if image fails
      ctx.fillStyle = '#1a8cff';
      ctx.font = '900 36px Outfit, Plus Jakarta Sans, sans-serif';
      ctx.fillText('GS', 50, 80);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 28px Outfit, Plus Jakarta Sans, sans-serif';
      ctx.fillText('GullyScore', 105, 78);
      drawTextElements();
    };
  };

  const handleDownload = () => {
    const link = document.createElement('a');
    link.download = `GullyScore_${match.teamA.name}_vs_${match.teamB.name}_${match.date}.png`;
    link.href = imageSrc;
    link.click();
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: '400px' }}>
        <div className="modal-header">
          <h3 className="modal-title">Share Scorecard</h3>
          <button type="button" className="modal-close-btn" onClick={onClose}>&times;</button>
        </div>
        <div className="modal-body" style={{ padding: '16px' }}>
          
          {/* Canvas hidden from viewport */}
          <canvas ref={canvasRef} style={{ display: 'none' }} />

          <div className="share-canvas-container">
            {imageSrc ? (
              <>
                <img src={imageSrc} className="share-preview-img" alt="Match Summary Share Card" />
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
                  Tap and hold the image to copy/share, or click the button below to download.
                </p>
              </>
            ) : (
              <div className="empty-state">Generating card...</div>
            )}
          </div>
        </div>
        <div className="modal-footer" style={{ justifyContent: 'center' }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
          <button type="button" className="btn btn-primary" onClick={handleDownload} disabled={!imageSrc}>
            Download Image
          </button>
        </div>
      </div>
    </div>
  );
}
