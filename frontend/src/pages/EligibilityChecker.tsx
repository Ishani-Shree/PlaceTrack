import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Search,
  SlidersHorizontal,
  ArrowUpDown,
  Star,
  Shield,
  TrendingUp,
  ExternalLink,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import Card, { CardBody } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

// ─── Tier classification ─────────────────────────────────────────────────────

const TIER1_KEYWORDS = [
  'google', 'microsoft', 'amazon', 'apple', 'meta', 'goldman', 'deloitte', 'mckinsey',
];

type Tier = 1 | 2;

interface EligibilityRequirements {
  tier: Tier;
  minCgpa: number;
  maxBacklogs: number;
}

interface CompanyResult {
  company: any;
  tier: Tier;
  requirements: EligibilityRequirements;
  eligible: boolean;
  reason: string;
}

function getTier(name: string): Tier {
  const lower = (name || '').toLowerCase();
  return TIER1_KEYWORDS.some(kw => lower.includes(kw)) ? 1 : 2;
}

function getRequirements(tier: Tier): EligibilityRequirements {
  if (tier === 1) return { tier, minCgpa: 8.0, maxBacklogs: 0 };
  return { tier, minCgpa: 6.5, maxBacklogs: 2 };
}

function computeEligibility(
  company: any,
  cgpa: number,
  backlogs: number
): CompanyResult {
  const tier = getTier(company.name);
  const req = getRequirements(tier);
  const reasons: string[] = [];

  const cgpaOk = cgpa >= req.minCgpa;
  const backlogOk = backlogs <= req.maxBacklogs;

  if (!cgpaOk) reasons.push(`CGPA ${cgpa.toFixed(1)} < ${req.minCgpa.toFixed(1)} required`);
  if (!backlogOk) {
    reasons.push(
      req.maxBacklogs === 0
        ? 'Active backlogs not permitted'
        : `Backlogs ${backlogs} exceed limit of ${req.maxBacklogs}`
    );
  }

  return {
    company,
    tier,
    requirements: req,
    eligible: cgpaOk && backlogOk,
    reason: reasons.length === 0 ? 'All criteria met' : reasons.join(' · '),
  };
}

// ─── Sub-components ───────────────────────────────────────────────────────────

const InitialsAvatar: React.FC<{ name: string }> = ({ name }) => (
  <div
    className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-base flex-shrink-0"
    style={{ background: 'linear-gradient(135deg,#3b82f6,#0d9488)' }}
  >
    {(name || '?').charAt(0).toUpperCase()}
  </div>
);

const TierBadge: React.FC<{ tier: Tier }> = ({ tier }) =>
  tier === 1 ? (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-700">
      <Star size={10} className="fill-amber-500 stroke-none" /> Tier 1
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-700">
      <Shield size={10} /> Tier 2
    </span>
  );

const RequirementPill: React.FC<{ label: string; met: boolean }> = ({ label, met }) => (
  <span
    className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-md font-medium ${
      met
        ? 'bg-green-50 text-green-700 border border-green-200'
        : 'bg-red-50 text-red-600 border border-red-200'
    }`}
  >
    {met ? <CheckCircle2 size={11} /> : <XCircle size={11} />}
    {label}
  </span>
);

const CompanyCard: React.FC<{ result: CompanyResult; cgpa: number; backlogs: number }> = ({
  result,
  cgpa,
  backlogs,
}) => {
  const { company, tier, requirements, eligible, reason } = result;
  const [expanded, setExpanded] = useState(false);

  const cgpaOk = cgpa >= requirements.minCgpa;
  const backlogOk = backlogs <= requirements.maxBacklogs;

  return (
    <div
      className={`bg-white rounded-2xl border border-gray-200 shadow-sm flex overflow-hidden transition-shadow hover:shadow-md`}
    >
      {/* Color stripe */}
      <div className={`w-1 flex-shrink-0 ${eligible ? 'bg-green-500' : 'bg-red-400'}`} />

      <div className="flex-1 p-5">
        {/* Header row */}
        <div className="flex items-start gap-3">
          <InitialsAvatar name={company.name} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-gray-900 leading-tight">{company.name}</h3>
              <TierBadge tier={tier} />
            </div>
            <p className="text-xs text-gray-500 mt-0.5">{company.industry || 'Industry not specified'}</p>
          </div>

          {/* Eligibility icon */}
          <div className="flex-shrink-0 mt-0.5">
            {eligible ? (
              <CheckCircle2 size={22} className="text-green-500" />
            ) : (
              <XCircle size={22} className="text-red-400" />
            )}
          </div>
        </div>

        {/* Requirements row */}
        <div className="mt-3 flex flex-wrap gap-2">
          <RequirementPill
            label={`CGPA ≥ ${requirements.minCgpa.toFixed(1)}`}
            met={cgpaOk}
          />
          <RequirementPill
            label={
              requirements.maxBacklogs === 0
                ? 'No backlogs'
                : `Backlogs ≤ ${requirements.maxBacklogs}`
            }
            met={backlogOk}
          />
        </div>

        {/* Reason / detail row */}
        <div className="mt-3 flex items-center justify-between gap-2">
          <p className={`text-xs leading-relaxed ${eligible ? 'text-green-700' : 'text-red-600'}`}>
            {reason}
          </p>
          <button
            onClick={() => setExpanded(v => !v)}
            className="ml-auto flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors"
            aria-label={expanded ? 'Collapse' : 'Expand'}
          >
            {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>
        </div>

        {/* Expanded detail */}
        {expanded && (
          <div className="mt-3 pt-3 border-t border-gray-100 space-y-1.5">
            {company.location && (
              <p className="text-xs text-gray-500">
                <span className="font-medium text-gray-700">Location:</span> {company.location}
              </p>
            )}
            {company.description && (
              <p className="text-xs text-gray-500 line-clamp-2">{company.description}</p>
            )}
            {company.contactPerson?.name && (
              <p className="text-xs text-gray-500">
                <span className="font-medium text-gray-700">Contact:</span>{' '}
                {company.contactPerson.name}
                {company.contactPerson.position ? ` — ${company.contactPerson.position}` : ''}
              </p>
            )}
          </div>
        )}

        {/* Footer: Apply button for eligible */}
        {eligible && (
          <div className="mt-4">
            <Link to="/events">
              <Button variant="primary" size="sm" icon={<ExternalLink size={13} />} iconPosition="right">
                View Opportunities
              </Button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

// ─── Main page ────────────────────────────────────────────────────────────────

type SortOrder = 'eligible-first' | 'ineligible-first';

const EligibilityChecker: React.FC = () => {
  useAuth(); // ensure auth context is consumed (for future role-gating)

  const [companies, setCompanies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Student inputs
  const [cgpaInput, setCgpaInput] = useState('7.5');
  const [backlogsInput, setBacklogsInput] = useState('0');
  const [activeCgpa, setActiveCgpa] = useState(7.5);
  const [activeBacklogs, setActiveBacklogs] = useState(0);
  const [inputError, setInputError] = useState('');

  // UI filters
  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('eligible-first');
  const [filterTab, setFilterTab] = useState<'all' | 'eligible' | 'ineligible'>('all');

  const load = () => {
    setLoading(true);
    setError('');
    api
      .getCompanies()
      .then(data => setCompanies(Array.isArray(data) ? data : []))
      .catch(() => setError('Failed to load companies. Check that the backend is running.'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleCheck = (e: React.FormEvent) => {
    e.preventDefault();
    setInputError('');

    const cgpa = parseFloat(cgpaInput);
    const backlogs = parseInt(backlogsInput, 10);

    if (isNaN(cgpa) || cgpa < 0 || cgpa > 10) {
      setInputError('CGPA must be a number between 0 and 10.');
      return;
    }
    if (isNaN(backlogs) || backlogs < 0) {
      setInputError('Backlog count must be 0 or a positive integer.');
      return;
    }
    setActiveCgpa(cgpa);
    setActiveBacklogs(backlogs);
  };

  // Only active companies are checked for eligibility
  const activeCompanies = useMemo(
    () => companies.filter(c => c.status === 'active'),
    [companies]
  );

  const results: CompanyResult[] = useMemo(
    () => activeCompanies.map(c => computeEligibility(c, activeCgpa, activeBacklogs)),
    [activeCompanies, activeCgpa, activeBacklogs]
  );

  const eligibleCount = results.filter(r => r.eligible).length;
  const totalCount = results.length;
  const tier1Count = results.filter(r => r.tier === 1).length;

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    let list = results.filter(r => {
      const matchSearch =
        !q ||
        r.company.name.toLowerCase().includes(q) ||
        (r.company.industry || '').toLowerCase().includes(q);
      const matchTab =
        filterTab === 'all' ||
        (filterTab === 'eligible' && r.eligible) ||
        (filterTab === 'ineligible' && !r.eligible);
      return matchSearch && matchTab;
    });

    list = [...list].sort((a, b) => {
      if (sortOrder === 'eligible-first') {
        return a.eligible === b.eligible ? 0 : a.eligible ? -1 : 1;
      }
      return a.eligible === b.eligible ? 0 : a.eligible ? 1 : -1;
    });

    return list;
  }, [results, search, filterTab, sortOrder]);

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="animate-fade-in">
      {/* Page heading */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Eligibility Checker</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          See which companies you qualify for based on your academic profile.
        </p>
      </div>

      {/* Academic input card */}
      <Card className="mb-6" hover={false}>
        <CardBody>
          <form onSubmit={handleCheck}>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">
              Your Academic Profile
            </p>
            <div className="flex flex-col sm:flex-row gap-4 items-end">
              <div className="flex-1">
                <label
                  htmlFor="cgpa-input"
                  className="block text-xs font-semibold text-gray-600 mb-1.5"
                >
                  CGPA <span className="text-gray-400 font-normal">(out of 10)</span>
                </label>
                <input
                  id="cgpa-input"
                  type="number"
                  step="0.01"
                  min="0"
                  max="10"
                  value={cgpaInput}
                  onChange={e => setCgpaInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g. 7.5"
                />
              </div>
              <div className="flex-1">
                <label
                  htmlFor="backlogs-input"
                  className="block text-xs font-semibold text-gray-600 mb-1.5"
                >
                  Active Backlogs
                </label>
                <input
                  id="backlogs-input"
                  type="number"
                  step="1"
                  min="0"
                  value={backlogsInput}
                  onChange={e => setBacklogsInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g. 0"
                />
              </div>
              <Button type="submit" variant="primary" icon={<TrendingUp size={15} />}>
                Check Eligibility
              </Button>
            </div>

            {inputError && (
              <div className="mt-3 flex items-center gap-2 text-red-600 text-sm">
                <AlertTriangle size={14} />
                {inputError}
              </div>
            )}

            {/* Active criteria display */}
            <div className="mt-4 flex flex-wrap gap-3">
              <div className="flex items-center gap-1.5 text-xs text-gray-600 bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5">
                <span className="font-semibold">Checking with:</span>
                <span>CGPA {activeCgpa.toFixed(2)}</span>
                <span className="text-gray-300">|</span>
                <span>{activeBacklogs} backlog{activeBacklogs !== 1 ? 's' : ''}</span>
              </div>
            </div>
          </form>
        </CardBody>
      </Card>

      {/* Summary stats */}
      {!loading && !error && totalCount > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          <Card hover={false} className="!shadow-none">
            <CardBody className="!py-4">
              <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold">Eligible</p>
              <p className="text-2xl font-bold text-green-600 mt-1 tabular-nums">{eligibleCount}</p>
              <p className="text-xs text-gray-400 mt-0.5">of {totalCount} active</p>
            </CardBody>
          </Card>
          <Card hover={false} className="!shadow-none">
            <CardBody className="!py-4">
              <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold">Not Eligible</p>
              <p className="text-2xl font-bold text-red-500 mt-1 tabular-nums">
                {totalCount - eligibleCount}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">companies</p>
            </CardBody>
          </Card>
          <Card hover={false} className="!shadow-none">
            <CardBody className="!py-4">
              <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold">Tier 1</p>
              <p className="text-2xl font-bold text-amber-600 mt-1 tabular-nums">{tier1Count}</p>
              <p className="text-xs text-gray-400 mt-0.5">premium companies</p>
            </CardBody>
          </Card>
          <Card hover={false} className="!shadow-none">
            <CardBody className="!py-4">
              <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold">Match Rate</p>
              <p className="text-2xl font-bold text-blue-600 mt-1 tabular-nums">
                {totalCount > 0 ? Math.round((eligibleCount / totalCount) * 100) : 0}%
              </p>
              <p className="text-xs text-gray-400 mt-0.5">of companies</p>
            </CardBody>
          </Card>
        </div>
      )}

      {/* Eligibility key */}
      {!loading && !error && (
        <Card hover={false} className="mb-6 !shadow-none bg-gray-50 border-gray-100">
          <CardBody className="!py-3.5">
            <div className="flex flex-wrap gap-6 text-xs text-gray-600">
              <div className="flex items-center gap-2">
                <Star size={12} className="fill-amber-500 stroke-none text-amber-500" />
                <span>
                  <strong>Tier 1</strong> (Google, Microsoft, Amazon, Apple, Meta, Goldman, Deloitte, McKinsey)
                  — CGPA ≥ 8.0, zero backlogs
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Shield size={12} className="text-blue-600" />
                <span>
                  <strong>Tier 2</strong> (all other active companies) — CGPA ≥ 6.5, backlogs ≤ 2
                </span>
              </div>
            </div>
          </CardBody>
        </Card>
      )}

      {/* Search + sort + tabs */}
      {!loading && !error && totalCount > 0 && (
        <Card className="mb-6" hover={false}>
          <CardBody>
            <div className="flex flex-col md:flex-row gap-4">
              {/* Search */}
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Search by company name or industry…"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>

              {/* Filter tabs */}
              <div className="flex gap-2 items-center">
                <SlidersHorizontal size={14} className="text-gray-400 flex-shrink-0" />
                {(['all', 'eligible', 'ineligible'] as const).map(tab => (
                  <Button
                    key={tab}
                    variant={filterTab === tab ? 'primary' : 'outline'}
                    size="sm"
                    onClick={() => setFilterTab(tab)}
                  >
                    {tab === 'all' ? 'All' : tab === 'eligible' ? 'Eligible' : 'Not Eligible'}
                  </Button>
                ))}
              </div>

              {/* Sort */}
              <Button
                variant="outline"
                size="sm"
                icon={<ArrowUpDown size={13} />}
                onClick={() =>
                  setSortOrder(v =>
                    v === 'eligible-first' ? 'ineligible-first' : 'eligible-first'
                  )
                }
              >
                {sortOrder === 'eligible-first' ? 'Eligible first' : 'Not eligible first'}
              </Button>
            </div>
          </CardBody>
        </Card>
      )}

      {/* Content */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-sm">Loading companies…</p>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center py-20">
          <AlertTriangle className="h-10 w-10 text-red-400 mb-3" />
          <p className="text-red-600 font-medium text-sm mb-3">{error}</p>
          <Button variant="outline" icon={<RefreshCw size={15} />} onClick={load}>
            Retry
          </Button>
        </div>
      ) : totalCount === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400">
          <p className="text-sm">No active companies found in the system.</p>
        </div>
      ) : (
        <>
          {/* Two-column layout: Eligible | Not Eligible */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Eligible column */}
            {(filterTab === 'all' || filterTab === 'eligible') && (
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <CheckCircle2 size={18} className="text-green-500" />
                  <h2 className="text-base font-bold text-gray-900">
                    Eligible
                    <span className="ml-2 text-sm font-medium text-green-600">
                      ({filtered.filter(r => r.eligible).length})
                    </span>
                  </h2>
                </div>
                <div className="space-y-4">
                  {filtered.filter(r => r.eligible).length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 bg-gray-50 rounded-2xl border border-dashed border-gray-200 text-gray-400">
                      <XCircle size={32} className="mb-2 opacity-40" />
                      <p className="text-sm">No eligible companies match your filters.</p>
                    </div>
                  ) : (
                    filtered
                      .filter(r => r.eligible)
                      .map(r => (
                        <CompanyCard
                          key={r.company.id}
                          result={r}
                          cgpa={activeCgpa}
                          backlogs={activeBacklogs}
                        />
                      ))
                  )}
                </div>
              </div>
            )}

            {/* Not eligible column */}
            {(filterTab === 'all' || filterTab === 'ineligible') && (
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <XCircle size={18} className="text-red-400" />
                  <h2 className="text-base font-bold text-gray-900">
                    Not Eligible
                    <span className="ml-2 text-sm font-medium text-red-500">
                      ({filtered.filter(r => !r.eligible).length})
                    </span>
                  </h2>
                </div>
                <div className="space-y-4">
                  {filtered.filter(r => !r.eligible).length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 bg-gray-50 rounded-2xl border border-dashed border-gray-200 text-gray-400">
                      <CheckCircle2 size={32} className="mb-2 opacity-40" />
                      <p className="text-sm">You qualify for all companies — great work!</p>
                    </div>
                  ) : (
                    filtered
                      .filter(r => !r.eligible)
                      .map(r => (
                        <CompanyCard
                          key={r.company.id}
                          result={r}
                          cgpa={activeCgpa}
                          backlogs={activeBacklogs}
                        />
                      ))
                  )}
                </div>
              </div>
            )}

            {/* Full-width single column when filtering to one tab */}
            {filterTab === 'eligible' && (
              <div className="hidden lg:block" /> /* keep grid balanced */
            )}
          </div>

          {/* No results after search */}
          {filtered.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-gray-400">
              <Search size={32} className="mb-2 opacity-40" />
              <p className="text-sm">No companies match your search.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default EligibilityChecker;
