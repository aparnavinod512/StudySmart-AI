import React, { useState } from 'react';
import { FaTrashAlt } from 'react-icons/fa';

const Invite = () => {
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteMessage, setInviteMessage] = useState(
    "Hey! 👋 Check out this amazing Study Smart AI with Smart Drive app. 🚀"
  );
  const [invitedFriends, setInvitedFriends] = useState([]);

  const handleInviteFriend = () => {
    if (!inviteEmail.trim()) return;
    const newInvite = {
      email: inviteEmail,
      message: inviteMessage,
      status: "Pending",
    };
    setInvitedFriends((prev) => [...prev, newInvite]);
    setInviteEmail("");
    setInviteMessage(
      "Hey! 👋 Check out this amazing Study Smart AI with Smart Drive app. 🚀"
    );
  };

  const handleDeleteInvite = (index) => {
    setInvitedFriends(invitedFriends.filter((_, i) => i !== index));
  };

  return (
    <div className="invite-container">
      <div className="invite-card">
        <h2>🤝 Invite Your Friends</h2>
        <div className="invite-input-group">
          <input
            type="email"
            placeholder="Enter friend's email..."
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
          />
          <textarea
            rows="3"
            placeholder="Add a personal message..."
            value={inviteMessage}
            onChange={(e) => setInviteMessage(e.target.value)}
          />
          <button onClick={handleInviteFriend}>Send Invite</button>
        </div>

        <div className="invited-list">
          {invitedFriends.length === 0 ? (
            <p className="no-invite">No friends invited yet.</p>
          ) : (
            invitedFriends.map((friend, i) => (
              <div key={i} className="invited-item">
                <span className="email">{friend.email}</span>
                <span className="status">{friend.status}</span>
                <button
                  className="delete-invite"
                  onClick={() => handleDeleteInvite(i)}
                >
                  <FaTrashAlt />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Invite;
