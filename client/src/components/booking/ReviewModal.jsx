// ============================================================
// Review & Rating Modal (components/booking/ReviewModal.jsx)
// Completed booking ke baad 1-5 star rating & comment submit karta hai.
// ============================================================

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../common/Modal';
import RatingStars from '../common/RatingStars';
import api, { getErrorMessage } from '../../services/api';

export default function ReviewModal({ isOpen, onClose, booking, onSubmitted }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/reviews', {
        bookingId: booking._id,
        rating,
        comment,
      });
      toast.success(data.message || 'Review submitted!');
      onSubmitted?.(data.review);
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Rate & Review Service">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-sm font-bold text-slate-900">{booking?.serviceId?.title}</p>
          <p className="text-xs text-slate-500">Booking #{booking?.bookingNumber}</p>
        </div>

        <div className="text-center">
          <p className="label-text">Your Rating (1 to 5 Stars)</p>
          <div className="mt-2 flex justify-center">
            <RatingStars rating={rating} size="lg" interactive onChange={setRating} />
          </div>
          <p className="mt-1 text-xs font-semibold text-amber-600">{rating} out of 5 stars</p>
        </div>

        <div>
          <label className="label-text">Share your experience</label>
          <textarea
            rows={4}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Was the service provider punctual, polite, and skilled?"
            className="input-field"
            maxLength={800}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Submitting...' : 'Submit Review'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
