import React, { useState, useEffect } from 'react';

export default function WicketModal({
  isOpen,
  onClose,
  onSubmit,
  battingSquad, // Array of player objects {id, name}
  fieldingSquad, // Array of player objects {id, name}
  strikerId,
  nonStrikerId,
  batsmenStats, // Array of batsman stats in this innings
  bowlerName
}) {
  const [wicketType, setWicketType] = useState('bowled');
  const [dismissedId, setDismissedId] = useState(strikerId);
  const [fielderId, setFielderId] = useState('');
  const [newBatsmanId, setNewBatsmanId] = useState('');

  // Reset/update state when modal opens or striker/non-striker changes
  useEffect(() => {
    if (isOpen) {
      setWicketType('bowled');
      setDismissedId(strikerId);
      setFielderId('');
      
      // Determine players who haven't batted yet
      const battedIds = batsmenStats.filter(b => b.out || b.id === strikerId || b.id === nonStrikerId).map(b => b.id);
      const unbatted = battingSquad.filter(p => !battedIds.includes(p.id));
      if (unbatted.length > 0) {
        setNewBatsmanId(unbatted[0].id);
      } else {
        setNewBatsmanId('');
      }
    }
  }, [isOpen, strikerId, nonStrikerId, batsmenStats, battingSquad]);

  // Adjust dismissed player based on wicket type
  // For caught, bowled, lbw, stumped, hit wicket, the striker is typically dismissed
  // For run out or retired, it could be striker or non-striker
  useEffect(() => {
    if (['bowled', 'caught', 'lbw', 'stumped', 'hit_wicket'].includes(wicketType)) {
      setDismissedId(strikerId);
    }
  }, [wicketType, strikerId]);

  if (!isOpen) return null;

  // Find remaining unbatted players
  const battedIds = batsmenStats.filter(b => b.out || b.id === strikerId || b.id === nonStrikerId).map(b => b.id);
  // Exception: the one currently being dismissed is now out, but we don't count him in unbatted.
  const unbatted = battingSquad.filter(p => !battedIds.includes(p.id));
  const hasRemainingBatsmen = unbatted.length > 0;

  const handleSubmit = (e) => {
    e.preventDefault();
    
    const dismissedPlayer = battingSquad.find(p => p.id === dismissedId);
    const fielder = fieldingSquad.find(p => p.id === fielderId);

    const wicketData = {
      type: wicketType,
      playerOutId: dismissedId,
      playerOutName: dismissedPlayer ? dismissedPlayer.name : 'Batsman',
      fielderId: fielderId || null,
      fielderName: fielder ? fielder.name : null,
      newBatsmanId: hasRemainingBatsmen ? newBatsmanId : null,
      bowlerName: bowlerName
    };

    onSubmit(wicketData);
  };

  const showFielderSelect = ['caught', 'stumped', 'run_out'].includes(wicketType);

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h3 className="modal-title">Dismissal Details</h3>
          <button type="button" className="modal-close-btn" onClick={onClose}>&times;</button>
        </div>
        
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            
            {/* Wicket Type */}
            <div className="form-group">
              <label className="form-label">How was the wicket lost?</label>
              <select 
                className="form-control"
                value={wicketType}
                onChange={(e) => setWicketType(e.target.value)}
              >
                <option value="bowled">Bowled</option>
                <option value="caught">Caught</option>
                <option value="run_out">Run Out</option>
                <option value="stumped">Stumped</option>
                <option value="lbw">LBW</option>
                <option value="hit_wicket">Hit Wicket</option>
                <option value="retired">Retired / Retired Hurt</option>
              </select>
            </div>

            {/* Who is Out */}
            <div className="form-group">
              <label className="form-label">Batsman Dismissed</label>
              <select
                className="form-control"
                value={dismissedId}
                onChange={(e) => setDismissedId(e.target.value)}
                disabled={['bowled', 'caught', 'lbw', 'stumped', 'hit_wicket'].includes(wicketType)}
              >
                <option value={strikerId}>
                  {battingSquad.find(p => p.id === strikerId)?.name} (Striker)
                </option>
                {nonStrikerId && (
                  <option value={nonStrikerId}>
                    {battingSquad.find(p => p.id === nonStrikerId)?.name} (Non-Striker)
                  </option>
                )}
              </select>
            </div>

            {/* Fielder involved */}
            {showFielderSelect && (
              <div className="form-group">
                <label className="form-label">Fielder Involved</label>
                <select
                  className="form-control"
                  value={fielderId}
                  onChange={(e) => setFielderId(e.target.value)}
                  required={wicketType === 'run_out'} // run out requires a fielder in most apps, or keep optional
                >
                  <option value="">-- Select Fielder --</option>
                  {fieldingSquad.map(f => (
                    <option key={f.id} value={f.id}>{f.name}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Next Batsman */}
            {hasRemainingBatsmen && wicketType !== 'retired' && wicketType !== 'retired_hurt' && (
              <div className="form-group">
                <label className="form-label">Next Batsman Entering</label>
                <select
                  className="form-control"
                  value={newBatsmanId}
                  onChange={(e) => setNewBatsmanId(e.target.value)}
                  required
                >
                  {unbatted.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
            )}

            {!hasRemainingBatsmen && wicketType !== 'retired' && wicketType !== 'retired_hurt' && (
              <div className="chip primary" style={{ width: '100%', justifyContent: 'center', padding: '10px', marginTop: '10px' }}>
                ⚠️ Last Wicket! Team will be All Out.
              </div>
            )}

          </div>
          
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-danger">
              Confirm Wicket
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
