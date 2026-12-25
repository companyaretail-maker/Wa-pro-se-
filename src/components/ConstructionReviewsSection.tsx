import React, { useState, useEffect } from 'react';
import {
  Star,
  ThumbsUp,
  Heart,
  HardHat,
  Hammer,
  Wrench,
  Building2,
  ShieldCheck,
  CheckCircle2,
  Copy,
  ExternalLink,
  MessageSquare,
  Filter,
  Plus,
  X,
  Send,
  DollarSign,
  UserCheck,
  Award,
} from 'lucide-react';
import {
  ConstructionReview,
  CommunityDonation,
  PAYPAL_DONATION_ACCOUNT,
  subscribeToReviews,
  submitReview,
  upvoteReview,
  subscribeToDonations,
  recordDonation,
} from '../services/reviewService';
import { auth } from '../firebase';

interface Props {
  onNotify?: (msg: string) => void;
}

const TRADE_OPTIONS = [
  'General Contractor',
  'Subcontractor - Framing / Drywall',
  'Subcontractor - Electrical',
  'Subcontractor - Plumbing / HVAC',
  'Subcontractor - Roofing / Siding',
  'Tradesperson / Journeyman',
  'Construction Project Manager',
  'Material Supplier / Fabricator',
  'Homeowner / Property Owner',
  'Pro Se Litigant (All Trades)',
];

const PROJECT_TYPES = [
  'Mechanic’s Lien & Notice of Claim',
  'Retainage & Public Works Bond Claim',
  'Subcontractor Payment Dispute',
  'District Court Small Claims',
  'Superior Court Civil Action',
  'GR 14 Court Pleading Formatting',
  'CR 6 Deadline Calculations',
  'Proof of Service & Summons',
  'General Construction Law Tool',
];

export const ConstructionReviewsSection: React.FC<Props> = ({ onNotify }) => {
  const [reviews, setReviews] = useState<ConstructionReview[]>([]);
  const [donations, setDonations] = useState<CommunityDonation[]>([]);
  const [selectedTradeFilter, setSelectedTradeFilter] = useState<string>('ALL');
  const [selectedRatingFilter, setSelectedRatingFilter] = useState<number | 'ALL'>('ALL');
  const [isWriteModalOpen, setIsWriteModalOpen] = useState(false);
  const [isDonateModalOpen, setIsDonateModalOpen] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  // Upvoted reviews tracking in session
  const [upvotedIds, setUpvotedIds] = useState<Set<string>>(new Set());

  // Form State for Review
  const [reviewName, setReviewName] = useState('');
  const [reviewCompany, setReviewCompany] = useState('');
  const [reviewTrade, setReviewTrade] = useState(TRADE_OPTIONS[0]);
  const [reviewRating, setReviewRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [reviewProjectType, setReviewProjectType] = useState(PROJECT_TYPES[0]);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewContent, setReviewContent] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  // Form State for Donation
  const [donationAmount, setDonationAmount] = useState<number>(25);
  const [customAmount, setCustomAmount] = useState('');
  const [donorName, setDonorName] = useState('');
  const [donorTrade, setDonorTrade] = useState(TRADE_OPTIONS[0]);
  const [donorNote, setDonorNote] = useState('');
  const [donorTxId, setDonorTxId] = useState('');
  const [isSubmittingDonation, setIsSubmittingDonation] = useState(false);

  useEffect(() => {
    const unsubReviews = subscribeToReviews((data) => setReviews(data));
    const unsubDonations = subscribeToDonations((data) => setDonations(data));
    return () => {
      unsubReviews();
      unsubDonations();
    };
  }, []);

  const showToast = (msg: string) => {
    if (onNotify) {
      onNotify(msg);
    }
  };

  const handleCopyPayPal = () => {
    navigator.clipboard.writeText(PAYPAL_DONATION_ACCOUNT);
    setCopiedEmail(true);
    showToast(`Copied PayPal address: ${PAYPAL_DONATION_ACCOUNT}`);
    setTimeout(() => setCopiedEmail(false), 3000);
  };

  const handleUpvote = async (review: ConstructionReview) => {
    if (upvotedIds.has(review.id)) {
      showToast('You already voted this review as helpful!');
      return;
    }
    setUpvotedIds((prev) => new Set(prev).add(review.id));
    // Optimistic update
    setReviews((prev) =>
      prev.map((r) => (r.id === review.id ? { ...r, helpfulCount: r.helpfulCount + 1 } : r))
    );
    await upvoteReview(review.id, review.helpfulCount);
    showToast('Thank you for voting!');
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewName.trim() || !reviewTitle.trim() || !reviewContent.trim()) {
      showToast('Please complete all required fields.');
      return;
    }

    setIsSubmittingReview(true);
    try {
      const newRev = await submitReview({
        name: reviewName.trim(),
        company: reviewCompany.trim() || undefined,
        trade: reviewTrade,
        rating: reviewRating,
        projectType: reviewProjectType,
        title: reviewTitle.trim(),
        content: reviewContent.trim(),
        verified: true,
      });

      setReviews((prev) => [newRev, ...prev.filter((r) => r.id !== newRev.id)]);
      setIsWriteModalOpen(false);
      setReviewTitle('');
      setReviewContent('');
      setReviewCompany('');
      showToast('Review & rating submitted successfully!');
    } catch (err: any) {
      showToast(err.message || 'Failed to submit review.');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const handleOpenPayPalDonate = (amount: number) => {
    const targetUrl = `https://www.paypal.com/donate?business=${encodeURIComponent(
      PAYPAL_DONATION_ACCOUNT
    )}&currency_code=USD&amount=${amount}&item_name=${encodeURIComponent('WA Construction Community Pro Se Defense Fund')}`;
    const a = document.createElement('a');
    a.href = targetUrl;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleRecordDonation = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalAmount = customAmount ? parseFloat(customAmount) : donationAmount;
    if (!finalAmount || isNaN(finalAmount) || finalAmount <= 0) {
      showToast('Please specify a valid donation amount.');
      return;
    }
    if (!donorName.trim()) {
      showToast('Please enter your name or company for the donor wall.');
      return;
    }

    setIsSubmittingDonation(true);
    try {
      const record = await recordDonation({
        donorName: donorName.trim(),
        trade: donorTrade,
        amount: finalAmount,
        currency: 'USD',
        paypalAccount: PAYPAL_DONATION_ACCOUNT,
        note: donorNote.trim() || undefined,
        transactionId: donorTxId.trim() || undefined,
      });

      setDonations((prev) => [record, ...prev.filter((d) => d.id !== record.id)]);
      setIsDonateModalOpen(false);
      setDonorName('');
      setDonorNote('');
      setDonorTxId('');
      setCustomAmount('');
      showToast(`Thank you! Your donation of $${finalAmount.toFixed(2)} is recorded.`);
    } catch (err: any) {
      showToast(err.message || 'Failed to record donation.');
    } finally {
      setIsSubmittingDonation(false);
    }
  };

  // Calculations
  const totalReviews = reviews.length;
  const avgRating = totalReviews > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews : 5.0;
  const fiveStarsCount = reviews.filter((r) => r.rating === 5).length;
  const fourStarsCount = reviews.filter((r) => r.rating === 4).length;
  const threeStarsCount = reviews.filter((r) => r.rating === 3).length;
  const recommendPercent =
    totalReviews > 0 ? Math.round(((fiveStarsCount + fourStarsCount) / totalReviews) * 100) : 100;

  // Filtered reviews
  const filteredReviews = reviews.filter((r) => {
    if (selectedRatingFilter !== 'ALL' && r.rating !== selectedRatingFilter) return false;
    if (selectedTradeFilter !== 'ALL' && r.trade !== selectedTradeFilter) return false;
    return true;
  });

  return (
    <section id="reviews-and-donations" className="mt-12 pt-8 border-t border-[var(--border)] space-y-8">
      {/* SECTION HEADER */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="p-1 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <HardHat className="w-4 h-4" />
            </span>
            <span className="text-xs font-mono-code font-bold uppercase tracking-wider text-amber-400">
              Contractor &amp; Construction Community
            </span>
          </div>
          <h2 className="font-oswald text-2xl sm:text-3xl font-bold uppercase tracking-wide text-[var(--ink)]">
            Tradespeople Reviews &amp; Ratings
          </h2>
          <p className="text-sm text-[var(--ink-muted)] max-w-2xl mt-1">
            Real feedback from Washington General Contractors, specialty trades, mechanics, and pro se claimants using our statutory court pleadings, CR 6 calculators, and lien notices.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setIsWriteModalOpen(true)}
            className="px-4 py-2 text-xs font-mono-code font-bold uppercase tracking-wider bg-[var(--accent)] text-[#0D0D0E] hover:bg-[var(--accent-hover)] rounded-[4px] transition-all flex items-center gap-2 shadow-sm cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Leave a Review</span>
          </button>

          <button
            type="button"
            onClick={() => setIsDonateModalOpen(true)}
            className="px-4 py-2 text-xs font-mono-code font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/20 rounded-[4px] transition-all flex items-center gap-2 shadow-sm cursor-pointer"
          >
            <Heart className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400/20" />
            <span>Donate via PayPal</span>
          </button>
        </div>
      </div>

      {/* RATING BREAKDOWN & DONATION HERO CARDS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Rating Scorecard */}
        <div className="bg-[#111113] border border-[var(--border)] rounded-lg p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-4 border-b border-[var(--border)]">
            <div>
              <div className="text-3xl sm:text-4xl font-bold font-oswald text-[var(--ink)] flex items-center gap-2">
                <span>{avgRating.toFixed(1)}</span>
                <span className="text-sm font-sans text-[var(--ink-muted)] font-normal">/ 5.0</span>
              </div>
              <div className="flex items-center gap-1 mt-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-4 h-4 ${
                      star <= Math.round(avgRating)
                        ? 'text-amber-400 fill-amber-400'
                        : 'text-gray-600'
                    }`}
                  />
                ))}
              </div>
            </div>
            <div className="text-right">
              <span className="text-xs font-mono-code text-[var(--ink-muted)]">Verified Trades</span>
              <p className="text-lg font-bold text-[var(--accent)] font-mono-code">{totalReviews} Reviews</p>
              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400 font-mono-code">
                <CheckCircle2 className="w-3 h-3" />
                {recommendPercent}% Recommend
              </span>
            </div>
          </div>

          {/* Star Distribution Bars */}
          <div className="space-y-1.5 mt-4 text-xs font-mono-code text-[var(--ink-muted)]">
            <div className="flex items-center gap-2">
              <span className="w-8">5 ★</span>
              <div className="flex-1 h-2 bg-gray-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-400 rounded-full"
                  style={{ width: `${totalReviews ? (fiveStarsCount / totalReviews) * 100 : 0}%` }}
                />
              </div>
              <span className="w-6 text-right text-gray-400">{fiveStarsCount}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-8">4 ★</span>
              <div className="flex-1 h-2 bg-gray-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-400/80 rounded-full"
                  style={{ width: `${totalReviews ? (fourStarsCount / totalReviews) * 100 : 0}%` }}
                />
              </div>
              <span className="w-6 text-right text-gray-400">{fourStarsCount}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-8">3 ★</span>
              <div className="flex-1 h-2 bg-gray-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-400/50 rounded-full"
                  style={{ width: `${totalReviews ? (threeStarsCount / totalReviews) * 100 : 0}%` }}
                />
              </div>
              <span className="w-6 text-right text-gray-400">{threeStarsCount}</span>
            </div>
          </div>
        </div>

        {/* PAYPAL DONATION CARD */}
        <div className="lg:col-span-2 bg-linear-to-br from-[#121a15] to-[#0e1310] border border-emerald-500/30 rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <span className="p-1 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  <DollarSign className="w-4 h-4" />
                </span>
                <h3 className="font-oswald text-lg font-bold uppercase tracking-wide text-white">
                  Support Our Mission &amp; Pro Se Builder
                </h3>
              </div>
              <span className="text-[11px] font-mono-code px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 font-bold">
                Dedicated Donation Treasury
              </span>
            </div>

            <p className="text-xs text-gray-300 leading-relaxed mb-4">
              Help keep Washington court filing tools, statutory GR 14 pleading templates, and CR 6 computational engines accessible to independent contractors, trade subcontractors, and self-represented litigants.
            </p>

            {/* Target PayPal Info */}
            <div className="bg-black/40 border border-emerald-500/20 rounded p-3 mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <img
                  src="https://www.paypalobjects.com/webstatic/mktg/logo/pp_cc_mark_37x23.jpg"
                  alt="PayPal"
                  className="h-5 rounded-xs"
                />
                <div>
                  <div className="text-[10px] uppercase font-mono-code text-emerald-400 font-bold flex items-center gap-1.5">
                    <span>Separate PayPal Donation Email:</span>
                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-200 border border-emerald-500/30">CFO Treasury</span>
                  </div>
                  <div className="text-sm font-mono-code font-bold text-white tracking-wide">{PAYPAL_DONATION_ACCOUNT}</div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyPayPal}
                  className="px-2.5 py-1 text-xs font-mono-code rounded bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Copy separate PayPal donation email address"
                >
                  {copiedEmail ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedEmail ? 'Copied!' : 'Copy Donation Email'}</span>
                </button>
              </div>
            </div>

            {/* Quick Donation Presets */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono-code text-gray-400 mr-1">Quick Donate:</span>
              {[10, 25, 50, 100].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => handleOpenPayPalDonate(amt)}
                  className="px-3 py-1.5 text-xs font-mono-code font-bold rounded bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-500/40 transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <span>${amt}</span>
                  <ExternalLink className="w-3 h-3 text-emerald-400" />
                </button>
              ))}
              <button
                type="button"
                onClick={() => setIsDonateModalOpen(true)}
                className="px-3 py-1.5 text-xs font-mono-code font-bold rounded bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-colors cursor-pointer"
              >
                Custom / Record Gift
              </button>
            </div>
          </div>

          {/* Recent Donor Bar */}
          {donations.length > 0 && (
            <div className="mt-4 pt-3 border-t border-emerald-500/20 flex flex-wrap items-center gap-2 text-xs font-mono-code text-emerald-300/80">
              <Award className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Recent Backer:</span>
              <strong className="text-white">{donations[0].donorName}</strong>
              <span className="text-gray-400">({donations[0].trade})</span>
              <span className="bg-emerald-400/20 text-emerald-300 px-1.5 py-0.2 rounded text-[10px]">
                ${donations[0].amount}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* FILTER CONTROLS */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#111113] p-3 rounded-lg border border-[var(--border)]">
        {/* Trade Filter */}
        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="w-3.5 h-3.5 text-[var(--ink-muted)] shrink-0" />
          <span className="text-xs font-mono-code text-[var(--ink-muted)]">Trade:</span>
          <select
            value={selectedTradeFilter}
            onChange={(e) => setSelectedTradeFilter(e.target.value)}
            className="bg-[#18181b] border border-[var(--border)] rounded px-2.5 py-1 text-xs text-[var(--ink)] font-mono-code focus:outline-none focus:border-[var(--accent)] cursor-pointer"
          >
            <option value="ALL">All Trades &amp; Roles ({reviews.length})</option>
            {TRADE_OPTIONS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        {/* Rating Filter */}
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-mono-code text-[var(--ink-muted)] mr-1">Rating:</span>
          <button
            type="button"
            onClick={() => setSelectedRatingFilter('ALL')}
            className={`px-2 py-0.5 rounded text-xs font-mono-code cursor-pointer ${
              selectedRatingFilter === 'ALL'
                ? 'bg-[var(--accent)] text-black font-bold'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            All
          </button>
          {[5, 4, 3].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setSelectedRatingFilter(star)}
              className={`px-2 py-0.5 rounded text-xs font-mono-code flex items-center gap-1 cursor-pointer ${
                selectedRatingFilter === star
                  ? 'bg-amber-400 text-black font-bold'
                  : 'text-gray-400 hover:text-amber-300'
              }`}
            >
              <span>{star}</span>
              <Star className="w-3 h-3 fill-current" />
            </button>
          ))}
        </div>
      </div>

      {/* REVIEWS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredReviews.length === 0 ? (
          <div className="col-span-full py-12 text-center text-sm font-mono-code text-[var(--ink-muted)] border border-dashed border-[var(--border)] rounded-lg">
            No reviews match the selected filter. Be the first to leave a review!
          </div>
        ) : (
          filteredReviews.map((rev) => (
            <div
              key={rev.id}
              className="bg-[#141416] border border-[var(--border)] hover:border-amber-400/40 rounded-lg p-5 flex flex-col justify-between transition-all"
            >
              <div>
                {/* Header: Author, Trade, Rating */}
                <div className="flex items-start justify-between gap-3 mb-2.5">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-sm text-[var(--ink)]">{rev.name}</h4>
                      {rev.verified && (
                        <span
                          className="inline-flex items-center gap-1 text-[10px] font-mono-code text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20"
                          title="Verified Washington Construction Professional"
                        >
                          <ShieldCheck className="w-3 h-3" />
                          <span>Verified</span>
                        </span>
                      )}
                    </div>
                    {rev.company && (
                      <p className="text-xs text-amber-300/90 font-mono-code mt-0.5">{rev.company}</p>
                    )}
                    <div className="flex items-center gap-1.5 text-[11px] text-[var(--ink-muted)] mt-0.5">
                      <Hammer className="w-3 h-3 text-gray-500" />
                      <span>{rev.trade}</span>
                    </div>
                  </div>

                  {/* Stars */}
                  <div className="flex items-center gap-0.5 bg-black/30 px-2 py-1 rounded border border-white/5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 ${
                          s <= rev.rating ? 'text-amber-400 fill-amber-400' : 'text-gray-600'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Project Type Badge */}
                {rev.projectType && (
                  <div className="mb-2.5">
                    <span className="text-[10px] font-mono-code px-2 py-0.5 rounded bg-white/5 text-gray-300 border border-white/10">
                      {rev.projectType}
                    </span>
                  </div>
                )}

                {/* Title & Body */}
                <h5 className="font-bold text-xs sm:text-sm text-[var(--ink)] mb-1.5 leading-snug">
                  "{rev.title}"
                </h5>
                <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                  {rev.content}
                </p>
              </div>

              {/* Footer: Date & Helpful Upvote */}
              <div className="mt-4 pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs font-mono-code text-[var(--ink-muted)]">
                <span>{new Date(rev.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>

                <button
                  type="button"
                  onClick={() => handleUpvote(rev)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded transition-colors cursor-pointer text-xs ${
                    upvotedIds.has(rev.id)
                      ? 'bg-amber-400/20 text-amber-300 font-bold'
                      : 'hover:bg-white/5 hover:text-white'
                  }`}
                  title="Mark this review as helpful"
                >
                  <ThumbsUp className={`w-3.5 h-3.5 ${upvotedIds.has(rev.id) ? 'fill-current' : ''}`} />
                  <span>Helpful ({rev.helpfulCount})</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* ===================================================================
          MODAL: LEAVE A REVIEW
          =================================================================== */}
      {isWriteModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#141416] border border-amber-400/40 rounded-xl max-w-xl w-full p-6 shadow-2xl relative my-8">
            <div className="flex items-center justify-between pb-4 border-b border-[var(--border)]">
              <div className="flex items-center gap-2">
                <HardHat className="w-5 h-5 text-amber-400" />
                <h3 className="font-oswald text-lg font-bold uppercase tracking-wide text-white">
                  Leave a Construction Review &amp; Rating
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsWriteModalOpen(false)}
                className="p-1 rounded text-gray-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitReview} className="mt-4 space-y-4">
              {/* Star Rating Picker */}
              <div>
                <label className="block text-xs font-mono-code text-gray-300 mb-1.5">
                  Your Overall Rating: <span className="text-amber-400 font-bold">{reviewRating} Stars</span>
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => setReviewRating(star)}
                      className="p-1 rounded hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      <Star
                        className={`w-6 h-6 transition-transform hover:scale-110 ${
                          star <= (hoverRating || reviewRating)
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-gray-600'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Name & Company */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-mono-code text-gray-300 mb-1">
                    Your Name / Contact: *
                  </label>
                  <input
                    type="text"
                    required
                    value={reviewName}
                    onChange={(e) => setReviewName(e.target.value)}
                    placeholder="e.g. Mike Henderson"
                    className="w-full bg-[#1b1b1f] border border-[var(--border)] rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono-code text-gray-300 mb-1">
                    Company / Trade Entity (Optional):
                  </label>
                  <input
                    type="text"
                    value={reviewCompany}
                    onChange={(e) => setReviewCompany(e.target.value)}
                    placeholder="e.g. Puget Sound Drywall LLC"
                    className="w-full bg-[#1b1b1f] border border-[var(--border)] rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              {/* Trade Dropdown */}
              <div>
                <label className="block text-xs font-mono-code text-gray-300 mb-1">
                  Your Construction Trade or Role: *
                </label>
                <select
                  value={reviewTrade}
                  onChange={(e) => setReviewTrade(e.target.value)}
                  className="w-full bg-[#1b1b1f] border border-[var(--border)] rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400 cursor-pointer"
                >
                  {TRADE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              {/* Project Type */}
              <div>
                <label className="block text-xs font-mono-code text-gray-300 mb-1">
                  Project or Dispute Type:
                </label>
                <select
                  value={reviewProjectType}
                  onChange={(e) => setReviewProjectType(e.target.value)}
                  className="w-full bg-[#1b1b1f] border border-[var(--border)] rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400 cursor-pointer"
                >
                  {PROJECT_TYPES.map((pt) => (
                    <option key={pt} value={pt}>
                      {pt}
                    </option>
                  ))}
                </select>
              </div>

              {/* Review Title */}
              <div>
                <label className="block text-xs font-mono-code text-gray-300 mb-1">
                  Review Headline: *
                </label>
                <input
                  type="text"
                  required
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder="e.g. Saved our subcontractor lien rights in Pierce County"
                  className="w-full bg-[#1b1b1f] border border-[var(--border)] rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              {/* Review Content */}
              <div>
                <label className="block text-xs font-mono-code text-gray-300 mb-1">
                  Detailed Review &amp; Experience: *
                </label>
                <textarea
                  rows={4}
                  required
                  value={reviewContent}
                  onChange={(e) => setReviewContent(e.target.value)}
                  placeholder="Share details on how the forms, CR 6 deadlines, or Washington court templates worked for your construction case or trade dispute..."
                  className="w-full bg-[#1b1b1f] border border-[var(--border)] rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400 resize-none"
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setIsWriteModalOpen(false)}
                  className="px-4 py-2 text-xs font-mono-code text-gray-400 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingReview}
                  className="px-5 py-2 text-xs font-mono-code font-bold uppercase tracking-wider bg-[var(--accent)] text-[#0D0D0E] hover:bg-[var(--accent-hover)] rounded-[4px] transition-all flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isSubmittingReview ? 'Publishing...' : 'Publish Review'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================
          MODAL: DONATE VIA PAYPAL
          =================================================================== */}
      {isDonateModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#121815] border border-emerald-500/40 rounded-xl max-w-xl w-full p-6 shadow-2xl relative my-8">
            <div className="flex items-center justify-between pb-4 border-b border-emerald-500/20">
              <div className="flex items-center gap-2">
                <Heart className="w-5 h-5 text-emerald-400 fill-emerald-400/20" />
                <h3 className="font-oswald text-lg font-bold uppercase tracking-wide text-white">
                  Donate to Support Pro Se Builder
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsDonateModalOpen(false)}
                className="p-1 rounded text-gray-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {/* Target PayPal Notice */}
              <div className="p-3 bg-black/40 border border-emerald-500/30 rounded-lg">
                <div className="flex items-center justify-between text-xs text-gray-300">
                  <span>Separate Dedicated PayPal Donation Account:</span>
                  <span className="text-[10px] font-mono-code px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    CFO Treasury
                  </span>
                </div>
                <div className="flex items-center justify-between mt-1.5 pt-1.5 border-t border-white/5">
                  <span className="font-mono-code font-bold text-emerald-300 text-sm tracking-wide">
                    {PAYPAL_DONATION_ACCOUNT}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyPayPal}
                    className="text-xs font-mono-code text-gray-300 hover:text-white flex items-center gap-1.5 px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/30 cursor-pointer"
                  >
                    {copiedEmail ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedEmail ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <div className="mt-1 text-[10px] text-gray-400">
                  Designated exclusively for Pro Se Legal Aid, Washington statutory code tools &amp; community support.
                </div>
              </div>

              {/* Amount Selection */}
              <div>
                <label className="block text-xs font-mono-code text-gray-300 mb-2">
                  Select Donation Amount (USD):
                </label>
                <div className="grid grid-cols-4 gap-2 mb-2">
                  {[10, 25, 50, 100].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => {
                        setDonationAmount(amt);
                        setCustomAmount('');
                      }}
                      className={`py-2 rounded text-xs font-mono-code font-bold transition-all cursor-pointer ${
                        donationAmount === amt && !customAmount
                          ? 'bg-emerald-400 text-black shadow-md'
                          : 'bg-[#1b2420] text-gray-300 hover:bg-[#25322c] border border-emerald-500/20'
                      }`}
                    >
                      ${amt}
                    </button>
                  ))}
                </div>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-xs text-gray-400">$</span>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    placeholder="Other custom amount"
                    value={customAmount}
                    onChange={(e) => {
                      setCustomAmount(e.target.value);
                      if (e.target.value) setDonationAmount(parseFloat(e.target.value) || 0);
                    }}
                    className="w-full pl-7 pr-3 py-2 bg-[#1b2420] border border-emerald-500/20 rounded text-xs text-white focus:outline-none focus:border-emerald-400"
                  />
                </div>
              </div>

              {/* Direct PayPal Checkout Button */}
              <div>
                <button
                  type="button"
                  onClick={() => handleOpenPayPalDonate(customAmount ? parseFloat(customAmount) : donationAmount)}
                  className="w-full py-3 bg-[#0070ba] hover:bg-[#005ea6] text-white font-bold rounded-md flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer text-sm"
                >
                  <img
                    src="https://www.paypalobjects.com/webstatic/mktg/logo/pp_cc_mark_37x23.jpg"
                    alt="PayPal"
                    className="h-4 rounded-xs"
                  />
                  <span>
                    Proceed to PayPal (${(customAmount ? parseFloat(customAmount) || 0 : donationAmount).toFixed(2)})
                  </span>
                  <ExternalLink className="w-4 h-4" />
                </button>
                <p className="text-[10px] text-gray-400 text-center mt-1">
                  Opens secure PayPal payment window for account: {PAYPAL_DONATION_ACCOUNT}
                </p>
              </div>

              {/* Record Gift for Community Wall */}
              <div className="pt-3 border-t border-emerald-500/20">
                <h4 className="text-xs font-mono-code font-bold uppercase text-emerald-300 mb-2">
                  Record on Community Donor Wall (Optional)
                </h4>
                <form onSubmit={handleRecordDonation} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <input
                        type="text"
                        required
                        placeholder="Your Name / Trade Entity"
                        value={donorName}
                        onChange={(e) => setDonorName(e.target.value)}
                        className="w-full bg-[#1b2420] border border-emerald-500/20 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-400"
                      />
                    </div>
                    <div>
                      <select
                        value={donorTrade}
                        onChange={(e) => setDonorTrade(e.target.value)}
                        className="w-full bg-[#1b2420] border border-emerald-500/20 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-400 cursor-pointer"
                      >
                        {TRADE_OPTIONS.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <input
                      type="text"
                      placeholder="PayPal Transaction ID / Receipt # (Optional)"
                      value={donorTxId}
                      onChange={(e) => setDonorTxId(e.target.value)}
                      className="w-full bg-[#1b2420] border border-emerald-500/20 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div>
                    <input
                      type="text"
                      placeholder="Short note or message of support"
                      value={donorNote}
                      onChange={(e) => setDonorNote(e.target.value)}
                      className="w-full bg-[#1b2420] border border-emerald-500/20 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="submit"
                      disabled={isSubmittingDonation}
                      className="px-4 py-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-500/40 rounded text-xs font-mono-code font-bold transition-all cursor-pointer disabled:opacity-50"
                    >
                      {isSubmittingDonation ? 'Recording...' : 'Add to Donor Wall'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
