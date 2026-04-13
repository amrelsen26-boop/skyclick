import { useEffect, useState } from 'react'

const API_URL =
  (import.meta.env.VITE_API_URL?.trim() ||
    (typeof window !== 'undefined'
      ? `${window.location.origin}/api`
      : 'http://127.0.0.1:5000/api')
  ).replace(/\/$/, '')
const FRONTEND_ONLY_MODE = import.meta.env.VITE_FRONTEND_ONLY === 'true'
const AUTH_TOKEN_KEY = 'skyclick_auth_token'
const AUTH_USER_KEY = 'skyclick_auth_user'

const stages = [
  { key: 'NEW', label: 'New' },
  { key: 'CONTACTED', label: 'Contacted' },
  { key: 'QUALIFIED', label: 'Qualified' },
  { key: 'PROPOSAL', label: 'Proposal' },
  { key: 'WON', label: 'Won' },
  { key: 'LOST', label: 'Lost' },
]

const emptyLeadForm = {
  name: '',
  phone: '',
  email: '',
  source: '',
  dealValue: '',
  notes: '',
}

const emptyCampaignForm = {
  name: '',
  platform: '',
  dailyBudget: '',
  spend: '',
  clicks: '',
  impressions: '',
  leads: '',
  revenue: '',
}

const emptyAdsForm = {
  product: '',
  audience: '',
  offer: '',
  platform: '',
  tone: '',
}

const emptyVoiceForm = {
  to: '',
  leadName: '',
  businessName: 'SkyClick Agency',
  offer: 'a free strategy call',
}

const emptyMarketplaceForm = {
  leadId: '',
  title: '',
  description: '',
  price: '',
  commissionRate: '10',
}

const emptyFunnelForm = {
  name: '',
  description: '',
}

const emptyBrandingForm = {
  logoUrl: '',
  brandPrimaryColor: '#123b38',
  brandAccentColor: '#f97316',
  customDomain: '',
}

const emptyLoginForm = {
  email: 'admin@skyclick.local',
  password: 'Admin@123456',
}

const funnelStepTemplates = [
  {
    type: 'FORM',
    title: 'Lead Capture Form',
    description: 'Collect visitor contact details.',
    config: { fields: ['name', 'phone', 'email'] },
  },
  {
    type: 'ACTION',
    title: 'CRM Action',
    description: 'Create or update a CRM lead record.',
    config: { action: 'CREATE_LEAD' },
  },
  {
    type: 'AI_STEP',
    title: 'AI Qualification',
    description: 'Generate a qualification or scoring step.',
    config: { prompt: 'Score this lead and suggest the next best action.' },
  },
  {
    type: 'WHATSAPP_TRIGGER',
    title: 'WhatsApp Trigger',
    description: 'Send an automated WhatsApp follow-up.',
    config: { trigger: 'NEW_LEAD' },
  },
]

function App() {
  if (FRONTEND_ONLY_MODE) {
    return <FrontendPreviewApp />
  }

  const [authToken, setAuthToken] = useState('')
  const [sessionUser, setSessionUser] = useState(null)
  const [loginForm, setLoginForm] = useState(emptyLoginForm)
  const [isAuthenticating, setIsAuthenticating] = useState(false)
  const [authChecked, setAuthChecked] = useState(false)
  const [workspaces, setWorkspaces] = useState([])
  const [currentWorkspaceId, setCurrentWorkspaceId] = useState('')
  const [newWorkspaceName, setNewWorkspaceName] = useState('')
  const [brandingForm, setBrandingForm] = useState(emptyBrandingForm)
  const [analyticsSummary, setAnalyticsSummary] = useState(null)
  const [billingStatus, setBillingStatus] = useState(null)
  const [billingResult, setBillingResult] = useState('')
  const [leads, setLeads] = useState([])
  const [campaigns, setCampaigns] = useState([])
  const [campaignInsights, setCampaignInsights] = useState({})
  const [campaignDecisions, setCampaignDecisions] = useState({})
  const [autopilotLogs, setAutopilotLogs] = useState([])
  const [loadingInsightId, setLoadingInsightId] = useState(null)
  const [loadingDecisionId, setLoadingDecisionId] = useState(null)
  const [executingCampaignId, setExecutingCampaignId] = useState(null)
  const [leadForm, setLeadForm] = useState(emptyLeadForm)
  const [campaignForm, setCampaignForm] = useState(emptyCampaignForm)
  const [adsForm, setAdsForm] = useState(emptyAdsForm)
  const [adsResult, setAdsResult] = useState('')
  const [voiceForm, setVoiceForm] = useState(emptyVoiceForm)
  const [voiceResult, setVoiceResult] = useState('')
  const [voiceStatus, setVoiceStatus] = useState(null)
  const [funnelForm, setFunnelForm] = useState(emptyFunnelForm)
  const [funnels, setFunnels] = useState([])
  const [selectedFunnelId, setSelectedFunnelId] = useState(null)
  const [marketplaceForm, setMarketplaceForm] = useState(emptyMarketplaceForm)
  const [marketplaceListings, setMarketplaceListings] = useState([])
  const [myMarketplaceListings, setMyMarketplaceListings] = useState([])
  const [marketplacePurchases, setMarketplacePurchases] = useState([])
  const [marketplaceResult, setMarketplaceResult] = useState('')
  const [googleAdsStatus, setGoogleAdsStatus] = useState(null)
  const [googleAdsResult, setGoogleAdsResult] = useState('')
  const [metaAdsStatus, setMetaAdsStatus] = useState(null)
  const [metaAdsResult, setMetaAdsResult] = useState('')
  const [tikTokAdsStatus, setTikTokAdsStatus] = useState(null)
  const [tikTokAdsResult, setTikTokAdsResult] = useState('')
  const [dueFollowUps, setDueFollowUps] = useState([])
  const [followUpRunResult, setFollowUpRunResult] = useState('')
  const [chatMessage, setChatMessage] = useState('')
  const [chatReply, setChatReply] = useState('')
  const [isSendingChat, setIsSendingChat] = useState(false)
  const [isGeneratingAds, setIsGeneratingAds] = useState(false)
  const [isStartingVoiceCall, setIsStartingVoiceCall] = useState(false)
  const [isSyncingGoogleAds, setIsSyncingGoogleAds] = useState(false)
  const [isSyncingMetaAds, setIsSyncingMetaAds] = useState(false)
  const [isSyncingTikTokAds, setIsSyncingTikTokAds] = useState(false)
  const [isRunningFollowUps, setIsRunningFollowUps] = useState(false)
  const [isCreatingCheckout, setIsCreatingCheckout] = useState(false)
  const [isOpeningPortal, setIsOpeningPortal] = useState(false)
  const [isCreatingFunnel, setIsCreatingFunnel] = useState(false)
  const [isSavingFunnel, setIsSavingFunnel] = useState(false)
  const [isSavingBranding, setIsSavingBranding] = useState(false)
  const [isLoadingAnalytics, setIsLoadingAnalytics] = useState(false)
  const [isCreatingListing, setIsCreatingListing] = useState(false)
  const [buyingListingId, setBuyingListingId] = useState(null)
  const [whatsappStatus, setWhatsappStatus] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [activeStageFilter, setActiveStageFilter] = useState('ALL')
  const [draggedLeadId, setDraggedLeadId] = useState(null)
  const [isLoadingLeads, setIsLoadingLeads] = useState(true)
  const [isLoadingCampaigns, setIsLoadingCampaigns] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    initializeAuth()
  }, [])

  useEffect(() => {
    if (sessionUser) {
      loadWorkspaces()
    }
  }, [sessionUser])

  useEffect(() => {
    loadLeads()
  }, [searchTerm, activeStageFilter, currentWorkspaceId])

  useEffect(() => {
    loadCampaigns()
  }, [currentWorkspaceId])

  useEffect(() => {
    loadWhatsappStatus()
  }, [])

  useEffect(() => {
    loadVoiceStatus()
  }, [])

  useEffect(() => {
    loadDueFollowUps()
  }, [currentWorkspaceId])

  useEffect(() => {
    loadGoogleAdsStatus()
  }, [currentWorkspaceId])

  useEffect(() => {
    loadMetaAdsStatus()
  }, [currentWorkspaceId])

  useEffect(() => {
    loadTikTokAdsStatus()
  }, [currentWorkspaceId])

  useEffect(() => {
    loadAutopilotLogs()
  }, [currentWorkspaceId])

  useEffect(() => {
    loadBillingStatus()
  }, [currentWorkspaceId])

  useEffect(() => {
    loadMarketplaceData()
  }, [currentWorkspaceId])

  useEffect(() => {
    loadFunnels()
  }, [currentWorkspaceId])

  useEffect(() => {
    loadAnalyticsSummary()
  }, [currentWorkspaceId])

  useEffect(() => {
    const activeWorkspace = workspaces.find(
      (workspace) => String(workspace.id) === String(currentWorkspaceId),
    )

    if (!activeWorkspace) {
      setBrandingForm(emptyBrandingForm)
      return
    }

    setBrandingForm({
      logoUrl: activeWorkspace.logoUrl || '',
      brandPrimaryColor: activeWorkspace.brandPrimaryColor || '#123b38',
      brandAccentColor: activeWorkspace.brandAccentColor || '#f97316',
      customDomain: activeWorkspace.customDomain || '',
    })
  }, [workspaces, currentWorkspaceId])

  useEffect(() => {
    if (!currentWorkspaceId) {
      return
    }

    trackAnalytics('navigation', 'workspace_opened', {
      workspaceId: currentWorkspaceId,
    }).then(() => loadAnalyticsSummary())
  }, [currentWorkspaceId])

  async function authFetch(path, options = {}) {
    return fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        ...(options.headers || {}),
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      },
    })
  }

  async function workspaceFetch(path, options = {}) {
    return authFetch(path, {
      ...options,
      headers: {
        ...(options.headers || {}),
        ...(currentWorkspaceId
          ? { 'x-workspace-id': String(currentWorkspaceId) }
          : {}),
      },
    })
  }

  function persistAuth(token, user) {
    localStorage.setItem(AUTH_TOKEN_KEY, token)
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user))
    setAuthToken(token)
    setSessionUser(user)
  }

  function clearAuth() {
    localStorage.removeItem(AUTH_TOKEN_KEY)
    localStorage.removeItem(AUTH_USER_KEY)
    setAuthToken('')
    setSessionUser(null)
  }

  async function initializeAuth() {
    try {
      const storedToken = localStorage.getItem(AUTH_TOKEN_KEY)
      const storedUser = localStorage.getItem(AUTH_USER_KEY)

      if (!storedToken) {
        setAuthChecked(true)
        return
      }

      setAuthToken(storedToken)
      if (storedUser) {
        try {
          setSessionUser(JSON.parse(storedUser))
        } catch {
          localStorage.removeItem(AUTH_USER_KEY)
        }
      }

      const response = await fetch(`${API_URL}/auth/me`, {
        headers: {
          Authorization: `Bearer ${storedToken}`,
        },
      })

      if (!response.ok) {
        clearAuth()
        return
      }

      const data = await response.json()
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(data.user))
      setSessionUser(data.user)
    } catch {
      clearAuth()
    } finally {
      setAuthChecked(true)
    }
  }

  async function login(event) {
    event.preventDefault()

    if (!loginForm.email.trim() || !loginForm.password.trim()) {
      setError('Email and password are required.')
      return
    }

    try {
      setIsAuthenticating(true)
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: loginForm.email.trim(),
          password: loginForm.password,
        }),
      })
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not log in.')
      }

      persistAuth(data.token, data.user)
      setError('')
    } catch (loginError) {
      setError(loginError.message)
    } finally {
      setIsAuthenticating(false)
      setAuthChecked(true)
    }
  }

  function logout() {
    clearAuth()
    setCurrentWorkspaceId('')
    setWorkspaces([])
  }

  async function loadWorkspaces() {
    try {
      const response = await fetch(`${API_URL}/workspaces`)
      const data = await response.json()
      const nextWorkspaces = data.workspaces ?? []
      setWorkspaces(nextWorkspaces)
      if (!currentWorkspaceId && nextWorkspaces.length) {
        setCurrentWorkspaceId(String(nextWorkspaces[0].id))
      }
    } catch {
      setWorkspaces([])
    }
  }

  async function createWorkspace(event) {
    event.preventDefault()

    if (!newWorkspaceName.trim()) {
      setError('Workspace name is required.')
      return
    }

    try {
      const response = await fetch(`${API_URL}/workspaces`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newWorkspaceName.trim() }),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || 'Could not create workspace.')
      }

      setWorkspaces((current) => [...current, data.workspace])
      setCurrentWorkspaceId(String(data.workspace.id))
      setNewWorkspaceName('')
      setLeads([])
      setCampaigns([])
      setAutopilotLogs([])
      await trackAnalytics('workspace', 'workspace_created', {
        workspaceName: data.workspace.name,
        workspaceId: data.workspace.id,
      })
      await loadAnalyticsSummary()
      setError('')
    } catch (workspaceError) {
      setError(workspaceError.message)
    }
  }

  async function saveBranding(event) {
    event.preventDefault()

    if (!currentWorkspaceId) {
      setError('Select a workspace before saving branding.')
      return
    }

    try {
      setIsSavingBranding(true)
      const response = await workspaceFetch(`/workspaces/${currentWorkspaceId}/branding`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(brandingForm),
      })
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not save branding.')
      }

      setWorkspaces((current) =>
        current.map((workspace) =>
          String(workspace.id) === String(currentWorkspaceId) ? data.workspace : workspace,
        ),
      )
      await trackAnalytics('branding', 'branding_saved', {
        customDomain: data.workspace.customDomain,
        hasLogo: Boolean(data.workspace.logoUrl),
      })
      await loadAnalyticsSummary()
      setError('')
    } catch (brandingError) {
      setError(brandingError.message)
    } finally {
      setIsSavingBranding(false)
    }
  }

  async function loadLeads() {
    try {
      setIsLoadingLeads(true)
      const params = new URLSearchParams()
      if (searchTerm.trim()) params.set('search', searchTerm.trim())
      if (activeStageFilter !== 'ALL') params.set('stage', activeStageFilter)
      const response = await workspaceFetch(
        `/leads${params.toString() ? `?${params.toString()}` : ''}`,
      )
      const data = await response.json()
      setLeads(data.leads ?? [])
      setError('')
    } catch {
      setError('Could not load leads from the server.')
    } finally {
      setIsLoadingLeads(false)
    }
  }

  async function loadCampaigns() {
    try {
      setIsLoadingCampaigns(true)
      const response = await workspaceFetch('/campaigns')
      const data = await response.json()
      setCampaigns(data.campaigns ?? [])
    } catch {
      setError('Could not load campaigns from the server.')
    } finally {
      setIsLoadingCampaigns(false)
    }
  }

  async function loadWhatsappStatus() {
    try {
      const response = await fetch(`${API_URL}/whatsapp/status`)
      const data = await response.json()
      setWhatsappStatus(data)
    } catch {
      setWhatsappStatus(null)
    }
  }

  async function loadVoiceStatus() {
    try {
      const response = await fetch(`${API_URL}/voice/status`)
      const data = await response.json()
      setVoiceStatus(data)
    } catch {
      setVoiceStatus(null)
    }
  }

  async function loadDueFollowUps() {
    try {
      const response = await workspaceFetch('/followups/due')
      const data = await response.json()
      setDueFollowUps(data.leads ?? [])
    } catch {
      setDueFollowUps([])
    }
  }

  async function loadGoogleAdsStatus() {
    try {
      const response = await workspaceFetch('/google-ads/status')
      const data = await response.json()
      setGoogleAdsStatus(data)
    } catch {
      setGoogleAdsStatus(null)
    }
  }

  async function loadMetaAdsStatus() {
    try {
      const response = await workspaceFetch('/meta-ads/status')
      const data = await response.json()
      setMetaAdsStatus(data)
    } catch {
      setMetaAdsStatus(null)
    }
  }

  async function loadTikTokAdsStatus() {
    try {
      const response = await workspaceFetch('/tiktok-ads/status')
      const data = await response.json()
      setTikTokAdsStatus(data)
    } catch {
      setTikTokAdsStatus(null)
    }
  }

  async function loadAutopilotLogs() {
    try {
      const response = await workspaceFetch('/autopilot/logs')
      const data = await response.json()
      setAutopilotLogs(data.logs ?? [])
    } catch {
      setAutopilotLogs([])
    }
  }

  async function loadBillingStatus() {
    try {
      const response = await workspaceFetch('/billing/status')
      const data = await response.json()
      setBillingStatus(data)
    } catch {
      setBillingStatus(null)
    }
  }

  async function loadMarketplaceData() {
    try {
      const [listingsResponse, myListingsResponse, purchasesResponse] = await Promise.all([
        workspaceFetch('/marketplace/listings'),
        workspaceFetch('/marketplace/my-listings'),
        workspaceFetch('/marketplace/purchases'),
      ])

      const listingsData = await listingsResponse.json()
      const myListingsData = await myListingsResponse.json()
      const purchasesData = await purchasesResponse.json()

      setMarketplaceListings(listingsData.listings ?? [])
      setMyMarketplaceListings(myListingsData.listings ?? [])
      setMarketplacePurchases(purchasesData.purchases ?? [])
    } catch {
      setMarketplaceListings([])
      setMyMarketplaceListings([])
      setMarketplacePurchases([])
    }
  }

  async function loadFunnels() {
    try {
      const response = await workspaceFetch('/funnels')
      const data = await response.json()
      const nextFunnels = data.funnels ?? []
      setFunnels(nextFunnels)
      if (nextFunnels.length && !selectedFunnelId) {
        setSelectedFunnelId(nextFunnels[0].id)
      }
      if (!nextFunnels.length) {
        setSelectedFunnelId(null)
      }
    } catch {
      setFunnels([])
      setSelectedFunnelId(null)
    }
  }

  async function loadAnalyticsSummary() {
    if (!currentWorkspaceId) {
      setAnalyticsSummary(null)
      return
    }

    try {
      setIsLoadingAnalytics(true)
      const response = await workspaceFetch('/analytics/summary')
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || 'Could not load analytics summary.')
      }
      setAnalyticsSummary(data)
    } catch {
      setAnalyticsSummary(null)
    } finally {
      setIsLoadingAnalytics(false)
    }
  }

  async function trackAnalytics(eventType, eventName, metadata = {}) {
    if (!currentWorkspaceId) {
      return
    }

    try {
      await workspaceFetch('/analytics/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventType,
          eventName,
          actor: 'dashboard',
          path: window.location.pathname,
          metadata,
        }),
      })
    } catch {
      return
    }
  }

  async function createLead(event) {
    event.preventDefault()
    try {
      const response = await workspaceFetch('/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...leadForm,
          name: leadForm.name.trim(),
          dealValue: leadForm.dealValue === '' ? null : Number(leadForm.dealValue),
        }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Could not create lead.')
      setLeads((current) => [data.lead, ...current])
      setLeadForm(emptyLeadForm)
      await trackAnalytics('lead', 'lead_created', {
        leadId: data.lead.id,
        source: data.lead.source || 'manual',
      })
      await loadAnalyticsSummary()
    } catch (submitError) {
      setError(submitError.message)
    }
  }

  async function createCampaign(event) {
    event.preventDefault()
    try {
      const response = await workspaceFetch('/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...campaignForm,
          name: campaignForm.name.trim(),
          dailyBudget:
            campaignForm.dailyBudget === '' ? null : Number(campaignForm.dailyBudget),
          spend: Number(campaignForm.spend || 0),
          clicks: Number(campaignForm.clicks || 0),
          impressions: Number(campaignForm.impressions || 0),
          leads: Number(campaignForm.leads || 0),
          revenue: Number(campaignForm.revenue || 0),
        }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Could not create campaign.')
      setCampaigns((current) => [data.campaign, ...current])
      setCampaignForm(emptyCampaignForm)
      await trackAnalytics('campaign', 'campaign_created', {
        campaignId: data.campaign.id,
        platform: data.campaign.platform || 'manual',
      })
      await loadAnalyticsSummary()
    } catch (submitError) {
      setError(submitError.message)
    }
  }

  async function moveLeadToStage(leadId, stage) {
    const previousLeads = leads
    setLeads((current) =>
      current.map((lead) => (lead.id === leadId ? { ...lead, stage } : lead)),
    )
    try {
      const response = await workspaceFetch(`/leads/${leadId}/stage`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stage }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Could not update lead stage.')
      setLeads((current) =>
        current.map((lead) => (lead.id === leadId ? data.lead : lead)),
      )
    } catch (moveError) {
      setLeads(previousLeads)
      setError(moveError.message)
    }
  }

  async function deleteCampaign(campaignId) {
    const previousCampaigns = campaigns
    setCampaigns((current) => current.filter((campaign) => campaign.id !== campaignId))
    try {
      const response = await workspaceFetch(`/campaigns/${campaignId}`, {
        method: 'DELETE',
      })
      if (!response.ok) throw new Error('Could not delete campaign.')
    } catch (deleteError) {
      setCampaigns(previousCampaigns)
      setError(deleteError.message)
    }
  }

  async function analyzeCampaign(campaign) {
    try {
      setLoadingInsightId(campaign.id)
      const response = await fetch(`${API_URL}/ai/analyze-campaign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ campaign }),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || 'Could not analyze campaign.')
      }
      setCampaignInsights((current) => ({
        ...current,
        [campaign.id]: data.insight,
      }))
      setError('')
    } catch (analysisError) {
      setError(analysisError.message)
      setCampaignInsights((current) => ({
        ...current,
        [campaign.id]: analysisError.message,
      }))
    } finally {
      setLoadingInsightId(null)
    }
  }

  async function decideCampaignAction(campaign) {
    try {
      setLoadingDecisionId(campaign.id)
      const response = await fetch(`${API_URL}/ai/decision-engine`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ campaign }),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || 'Could not generate decision.')
      }
      setCampaignDecisions((current) => ({
        ...current,
        [campaign.id]: data.decision,
      }))
      setError('')
    } catch (decisionError) {
      setError(decisionError.message)
      setCampaignDecisions((current) => ({
        ...current,
        [campaign.id]: {
          action: 'KEEP',
          confidence: 0,
          rationale: decisionError.message,
          nextStep: 'Fix the decision engine error and try again.',
          mode: 'error',
        },
      }))
    } finally {
      setLoadingDecisionId(null)
    }
  }

  async function executeAutopilot(campaign) {
    try {
      setExecutingCampaignId(campaign.id)
      const response = await workspaceFetch(`/autopilot/execute/${campaign.id}`, {
        method: 'POST',
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || 'Could not execute autopilot action.')
      }
      setCampaigns((current) =>
        current.map((item) => (item.id === campaign.id ? data.campaign : item)),
      )
      setCampaignDecisions((current) => ({
        ...current,
        [campaign.id]: data.decision,
      }))
      await loadAutopilotLogs()
      setError('')
    } catch (executionError) {
      setError(executionError.message)
    } finally {
      setExecutingCampaignId(null)
    }
  }

  async function startBillingCheckout(planKey) {
    try {
      setIsCreatingCheckout(true)
      const response = await workspaceFetch('/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: planKey }),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || 'Could not create checkout session.')
      }
      setBillingResult(
        `${data.mode === 'mock' ? 'Mock' : 'Live'} checkout ready for ${planKey}.`,
      )
      await loadBillingStatus()
    } catch (billingError) {
      setError(billingError.message)
      setBillingResult(billingError.message)
    } finally {
      setIsCreatingCheckout(false)
    }
  }

  async function openBillingPortal() {
    try {
      setIsOpeningPortal(true)
      const response = await workspaceFetch('/billing/portal', {
        method: 'POST',
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || 'Could not open billing portal.')
      }
      setBillingResult(`${data.mode === 'mock' ? 'Mock' : 'Live'} portal session ready.`)
    } catch (billingError) {
      setError(billingError.message)
      setBillingResult(billingError.message)
    } finally {
      setIsOpeningPortal(false)
    }
  }

  async function createMarketplaceListing(event) {
    event.preventDefault()

    if (!marketplaceForm.leadId || !marketplaceForm.title.trim()) {
      setError('Lead and listing title are required.')
      return
    }

    try {
      setIsCreatingListing(true)
      const response = await workspaceFetch('/marketplace/listings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          leadId: Number(marketplaceForm.leadId),
          title: marketplaceForm.title.trim(),
          description: marketplaceForm.description.trim(),
          price: Number(marketplaceForm.price || 0),
          commissionRate: Number(marketplaceForm.commissionRate || 10),
        }),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || 'Could not create listing.')
      }
      setMarketplaceResult('Lead listed successfully in the marketplace.')
      setMarketplaceForm(emptyMarketplaceForm)
      await loadMarketplaceData()
      setError('')
    } catch (marketplaceError) {
      setError(marketplaceError.message)
      setMarketplaceResult(marketplaceError.message)
    } finally {
      setIsCreatingListing(false)
    }
  }

  async function createFunnel(event) {
    event.preventDefault()

    if (!funnelForm.name.trim()) {
      setError('Funnel name is required.')
      return
    }

    try {
      setIsCreatingFunnel(true)
      const response = await workspaceFetch('/funnels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: funnelForm.name.trim(),
          description: funnelForm.description.trim(),
        }),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || 'Could not create funnel.')
      }
      setFunnels((current) => [data.funnel, ...current])
      setSelectedFunnelId(data.funnel.id)
      setFunnelForm(emptyFunnelForm)
      await trackAnalytics('funnel', 'funnel_created', {
        funnelId: data.funnel.id,
        funnelName: data.funnel.name,
      })
      await loadAnalyticsSummary()
      setError('')
    } catch (funnelError) {
      setError(funnelError.message)
    } finally {
      setIsCreatingFunnel(false)
    }
  }

  function updateSelectedFunnel(updater) {
    setFunnels((current) =>
      current.map((funnel) =>
        funnel.id === selectedFunnelId ? updater(funnel) : funnel,
      ),
    )
  }

  function addFunnelStep(template) {
    if (!selectedFunnelId) return

    updateSelectedFunnel((funnel) => ({
      ...funnel,
      steps: [
        ...(funnel.steps || []),
        {
          ...template,
          id: `draft-${Date.now()}-${Math.random()}`,
        },
      ],
    }))
  }

  function updateFunnelStep(stepIndex, field, value) {
    updateSelectedFunnel((funnel) => ({
      ...funnel,
      steps: funnel.steps.map((step, index) =>
        index === stepIndex ? { ...step, [field]: value } : step,
      ),
    }))
  }

  function moveFunnelStep(stepIndex, direction) {
    updateSelectedFunnel((funnel) => {
      const nextSteps = [...funnel.steps]
      const targetIndex = stepIndex + direction

      if (targetIndex < 0 || targetIndex >= nextSteps.length) {
        return funnel
      }

      const [step] = nextSteps.splice(stepIndex, 1)
      nextSteps.splice(targetIndex, 0, step)

      return {
        ...funnel,
        steps: nextSteps,
      }
    })
  }

  function removeFunnelStep(stepIndex) {
    updateSelectedFunnel((funnel) => ({
      ...funnel,
      steps: funnel.steps.filter((_, index) => index !== stepIndex),
    }))
  }

  async function saveFunnel() {
    const selectedFunnel = funnels.find((funnel) => funnel.id === selectedFunnelId)

    if (!selectedFunnel) {
      setError('Select a funnel first.')
      return
    }

    try {
      setIsSavingFunnel(true)
      const response = await workspaceFetch(`/funnels/${selectedFunnel.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: selectedFunnel.name,
          description: selectedFunnel.description,
          status: selectedFunnel.status || 'DRAFT',
          steps: selectedFunnel.steps.map((step) => ({
            type: step.type,
            title: step.title,
            description: step.description,
            config: step.config || {},
          })),
        }),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || 'Could not save funnel.')
      }

      setFunnels((current) =>
        current.map((funnel) => (funnel.id === data.funnel.id ? data.funnel : funnel)),
      )
      await trackAnalytics('funnel', 'funnel_saved', {
        funnelId: data.funnel.id,
        steps: data.funnel.steps.length,
      })
      await loadAnalyticsSummary()
      setError('')
    } catch (funnelError) {
      setError(funnelError.message)
    } finally {
      setIsSavingFunnel(false)
    }
  }

  async function buyMarketplaceLead(listingId) {
    try {
      setBuyingListingId(listingId)
      const response = await workspaceFetch(`/marketplace/purchase/${listingId}`, {
        method: 'POST',
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || 'Could not purchase lead.')
      }
      setMarketplaceResult(
        `Lead purchased. Commission charged: $${data.commissionAmount}.`,
      )
      await Promise.all([loadLeads(), loadMarketplaceData()])
      await trackAnalytics('marketplace', 'lead_purchased', {
        listingId,
        commissionAmount: data.commissionAmount,
      })
      await loadAnalyticsSummary()
      setError('')
    } catch (marketplaceError) {
      setError(marketplaceError.message)
      setMarketplaceResult(marketplaceError.message)
    } finally {
      setBuyingListingId(null)
    }
  }

  async function sendChatMessage(event) {
    event.preventDefault()

    if (!chatMessage.trim()) {
      setError('AI chat message is required.')
      return
    }

    try {
      setIsSendingChat(true)
      const response = await fetch(`${API_URL}/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: chatMessage.trim(),
        }),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || 'Could not get AI response.')
      }
      setChatReply(data.reply)
      setChatMessage('')
      setError('')
    } catch (chatError) {
      setError(chatError.message)
    } finally {
      setIsSendingChat(false)
    }
  }

  async function generateAds(event) {
    event.preventDefault()

    if (!adsForm.product.trim()) {
      setError('Product or service is required for ad generation.')
      return
    }

    try {
      setIsGeneratingAds(true)
      const response = await fetch(`${API_URL}/ai/generate-ads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product: adsForm.product.trim(),
          audience: adsForm.audience,
          offer: adsForm.offer,
          platform: adsForm.platform,
          tone: adsForm.tone,
        }),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || 'Could not generate ads.')
      }
      setAdsResult(data.result)
      setError('')
    } catch (adsError) {
      setError(adsError.message)
      setAdsResult(adsError.message)
    } finally {
      setIsGeneratingAds(false)
    }
  }

  async function startVoiceCall(event) {
    event.preventDefault()

    if (!voiceForm.to.trim()) {
      setError('Destination phone number is required for voice call.')
      return
    }

    try {
      setIsStartingVoiceCall(true)
      const response = await fetch(`${API_URL}/voice/call`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: voiceForm.to.trim(),
          leadName: voiceForm.leadName,
          businessName: voiceForm.businessName,
          offer: voiceForm.offer,
        }),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || 'Could not start voice call.')
      }
      setVoiceResult(
        `Call SID: ${data.callSid}\n\nScript:\n${data.script}\n\nAudio URL:\n${data.audioUrl}`,
      )
      setError('')
    } catch (voiceError) {
      setError(voiceError.message)
      setVoiceResult(voiceError.message)
    } finally {
      setIsStartingVoiceCall(false)
    }
  }

  async function runFollowUps() {
    try {
      setIsRunningFollowUps(true)
      const response = await workspaceFetch('/followups/run', {
        method: 'POST',
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || 'Could not run follow-up engine.')
      }
      setFollowUpRunResult(
        `Processed ${data.total} lead(s) for automatic follow-up.`,
      )
      await loadDueFollowUps()
      await loadLeads()
      await trackAnalytics('automation', 'followups_run', {
        total: data.total,
      })
      await loadAnalyticsSummary()
      setError('')
    } catch (followUpError) {
      setError(followUpError.message)
      setFollowUpRunResult(followUpError.message)
    } finally {
      setIsRunningFollowUps(false)
    }
  }

  async function markLeadResponded(leadId) {
    try {
      const response = await workspaceFetch(`/followups/mark-response/${leadId}`, {
        method: 'POST',
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || 'Could not mark lead as responded.')
      }
      setLeads((current) =>
        current.map((lead) => (lead.id === leadId ? data.lead : lead)),
      )
      await loadDueFollowUps()
      setError('')
    } catch (markError) {
      setError(markError.message)
    }
  }

  async function syncGoogleAds() {
    try {
      setIsSyncingGoogleAds(true)
      const response = await workspaceFetch('/google-ads/sync', {
        method: 'POST',
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || 'Could not sync Google Ads.')
      }
      setGoogleAdsResult(
        `${data.mode === 'sandbox' ? 'Sandbox' : 'Live'} sync imported ${data.imported} campaign(s).`,
      )
      await loadCampaigns()
      await loadGoogleAdsStatus()
      await trackAnalytics('integration', 'google_ads_sync', {
        mode: data.mode,
        imported: data.imported,
      })
      await loadAnalyticsSummary()
      setError('')
    } catch (syncError) {
      setError(syncError.message)
      setGoogleAdsResult(syncError.message)
    } finally {
      setIsSyncingGoogleAds(false)
    }
  }

  async function syncMetaAds() {
    try {
      setIsSyncingMetaAds(true)
      const response = await workspaceFetch('/meta-ads/sync', {
        method: 'POST',
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || 'Could not sync Meta Ads.')
      }
      setMetaAdsResult(
        `${data.mode === 'sandbox' ? 'Sandbox' : 'Live'} sync imported ${data.imported} campaign(s).`,
      )
      await loadCampaigns()
      await loadMetaAdsStatus()
      await trackAnalytics('integration', 'meta_ads_sync', {
        mode: data.mode,
        imported: data.imported,
      })
      await loadAnalyticsSummary()
      setError('')
    } catch (syncError) {
      setError(syncError.message)
      setMetaAdsResult(syncError.message)
    } finally {
      setIsSyncingMetaAds(false)
    }
  }

  async function syncTikTokAds() {
    try {
      setIsSyncingTikTokAds(true)
      const response = await workspaceFetch('/tiktok-ads/sync', {
        method: 'POST',
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || 'Could not sync TikTok Ads.')
      }
      setTikTokAdsResult(
        `${data.mode === 'sandbox' ? 'Sandbox' : 'Live'} sync imported ${data.imported} campaign(s).`,
      )
      await loadCampaigns()
      await loadTikTokAdsStatus()
      await trackAnalytics('integration', 'tiktok_ads_sync', {
        mode: data.mode,
        imported: data.imported,
      })
      await loadAnalyticsSummary()
      setError('')
    } catch (syncError) {
      setError(syncError.message)
      setTikTokAdsResult(syncError.message)
    } finally {
      setIsSyncingTikTokAds(false)
    }
  }

  const totalPipelineValue = leads.reduce(
    (sum, lead) => sum + (lead.dealValue || 0),
    0,
  )
  const totalSpend = campaigns.reduce((sum, campaign) => sum + campaign.spend, 0)
  const totalRevenue = campaigns.reduce((sum, campaign) => sum + campaign.revenue, 0)
  const totalCampaignLeads = campaigns.reduce(
    (sum, campaign) => sum + campaign.leads,
    0,
  )
  const selectedFunnel =
    funnels.find((funnel) => funnel.id === selectedFunnelId) || null
  const currentWorkspace =
    workspaces.find((workspace) => String(workspace.id) === String(currentWorkspaceId)) || null
  const brandPrimaryColor = brandingForm.brandPrimaryColor || '#123b38'
  const brandAccentColor = brandingForm.brandAccentColor || '#f97316'
  const overallRoi = totalSpend > 0 ? (((totalRevenue - totalSpend) / totalSpend) * 100).toFixed(2) : '0.00'
  const overallCpl = totalCampaignLeads > 0 ? (totalSpend / totalCampaignLeads).toFixed(2) : '0.00'
  const maxRevenue = Math.max(...campaigns.map((campaign) => campaign.revenue), 1)
  const maxSpend = Math.max(...campaigns.map((campaign) => campaign.spend), 1)
  const landingStats = [
    {
      label: 'Active Workspaces',
      value: String(workspaces.length || 1),
      detail: 'Isolated environments for agencies and teams',
    },
    {
      label: 'Tracked Revenue',
      value: `$${totalRevenue.toLocaleString()}`,
      detail: 'Unified campaign, pipeline, and billing visibility',
    },
    {
      label: 'Leads Managed',
      value: String(leads.length),
      detail: 'CRM, follow-up engine, and marketplace in one flow',
    },
  ]
  const landingPillars = [
    'AI copilot for chat, campaign analysis, and ad generation',
    'CRM pipeline, automations, and workspace isolation',
    'Google, Meta, and TikTok sync with autopilot execution',
  ]
  const landingTestimonials = [
    {
      quote: 'We replaced five disconnected tools with one operating layer the whole agency can actually use.',
      author: 'Mariam Hassan',
      role: 'Operations Lead, Cairo Growth Lab',
    },
    {
      quote: 'The branded client experience made our SaaS offer feel premium on day one.',
      author: 'Adel Farouk',
      role: 'Founder, Agency B',
    },
  ]
  const landingPlans = [
    {
      name: 'Starter',
      price: '$49',
      description: 'For boutique agencies building a single acquisition machine.',
    },
    {
      name: 'Pro',
      price: '$149',
      description: 'For teams running CRM, ads, AI, and automation in one dashboard.',
    },
    {
      name: 'Agency',
      price: '$399',
      description: 'For multi-team agencies selling white-label growth infrastructure.',
    },
  ]
  const analyticsTotals = analyticsSummary?.totals || {
    totalEvents: 0,
    uniqueEvents: 0,
  }

  if (!authChecked) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-slate-50">
        <div className="rounded-[2rem] border border-white/10 bg-slate-900/70 px-8 py-10 text-center">
          <p className="text-sm uppercase tracking-[0.28em] text-slate-400">SkyClick Agency OS</p>
          <h1 className="mt-3 text-3xl font-semibold text-white">Checking your session</h1>
        </div>
      </main>
    )
  }

  if (!sessionUser) {
    return (
      <main className="min-h-screen bg-[radial-gradient(circle_at_top,#123b38_0%,#08111f_45%,#020617_100%)] px-4 py-8 text-slate-50 md:px-8">
        <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl items-center gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="rounded-[2.5rem] border border-white/10 bg-white/[0.04] p-8 md:p-10">
            <p className="inline-flex rounded-full border border-emerald-300/25 bg-emerald-400/10 px-4 py-2 text-xs uppercase tracking-[0.3em] text-emerald-200">
              Production Readiness
            </p>
            <h1 className="mt-6 max-w-3xl text-5xl font-semibold leading-[1.02] text-white">
              Sign in to operate the full SkyClick Agency OS dashboard.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-8 text-slate-300">
              CRM, campaign analytics, AI automations, billing, marketplace, white-label
              branding, and analytics are now behind a real admin login flow.
            </p>
            <div className="mt-8 grid gap-3 md:grid-cols-3">
              <MetricCard label="Role" value="ADMIN" />
              <MetricCard label="URL" value={window.location.origin} />
              <MetricCard label="Mode" value="Protected Access" />
            </div>
          </section>

          <section className="rounded-[2.5rem] border border-white/10 bg-slate-950/70 p-8 shadow-2xl shadow-slate-950/40">
            <p className="text-sm uppercase tracking-[0.28em] text-slate-400">Admin Login</p>
            <h2 className="mt-3 text-3xl font-semibold text-white">Welcome back</h2>
            <p className="mt-3 text-sm leading-7 text-slate-300">
              Use the admin account below or replace it with your production credentials later.
            </p>
            <form onSubmit={login} className="mt-6 grid gap-4">
              <Field
                label="Email"
                value={loginForm.email}
                onChange={(value) => setLoginForm((current) => ({ ...current, email: value }))}
                placeholder="admin@skyclick.local"
              />
              <Field
                label="Password"
                type="password"
                value={loginForm.password}
                onChange={(value) => setLoginForm((current) => ({ ...current, password: value }))}
                placeholder="Admin password"
              />
              <button
                type="submit"
                disabled={isAuthenticating}
                className="rounded-2xl bg-emerald-400 px-5 py-3 font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:opacity-60"
              >
                {isAuthenticating ? 'Signing In...' : 'Sign In'}
              </button>
            </form>
            <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-sm leading-7 text-slate-300">
              <p>Email: <span className="text-white">admin@skyclick.local</span></p>
              <p>Password: <span className="text-white">Admin@123456</span></p>
            </div>
            {error ? (
              <p className="mt-4 rounded-2xl border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-sm text-rose-100">
                {error}
              </p>
            ) : null}
          </section>
        </div>
      </main>
    )
  }

  return (
    <main
      className="min-h-screen px-4 py-8 text-slate-50 md:px-8"
      style={{
        background: `radial-gradient(circle at top, ${brandPrimaryColor} 0%, #08111f 40%, #020617 100%)`,
      }}
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-8">
        <section className="flex flex-col gap-3 rounded-[2rem] border border-white/10 bg-slate-950/45 px-5 py-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Authenticated Session</p>
            <h2 className="mt-2 text-xl font-semibold text-white">
              {sessionUser.name} • {sessionUser.role}
            </h2>
            <p className="text-sm text-slate-300">{sessionUser.email}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/[0.08]"
          >
            Log Out
          </button>
        </section>

        <nav className="sticky top-4 z-30 rounded-[1.75rem] border border-white/10 bg-slate-950/85 px-4 py-4 backdrop-blur">
          <div className="flex flex-wrap gap-2">
            {[
              ['#landing', 'Landing'],
              ['#analytics', 'Analytics'],
              ['#workspace', 'Workspace'],
              ['#branding', 'Branding'],
              ['#billing', 'Billing'],
              ['#marketplace', 'Marketplace'],
              ['#funnels', 'Funnels'],
              ['#dashboard', 'Dashboard'],
              ['#crm', 'CRM'],
              ['#autopilot', 'Autopilot'],
              ['#ai-tools', 'AI'],
              ['#automation', 'Automation'],
              ['#integrations', 'Integrations'],
            ].map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-white/[0.08]"
              >
                {label}
              </a>
            ))}
          </div>
        </nav>
        <section
          id="landing"
          className="overflow-hidden rounded-[2.5rem] border border-white/10"
          style={{
            background: `linear-gradient(140deg, ${brandPrimaryColor}ee, #03111f 58%, ${brandAccentColor}55)`,
            boxShadow: `0 32px 90px ${brandPrimaryColor}55`,
          }}
        >
          <div className="grid gap-10 px-6 py-8 md:px-10 md:py-12 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <span
                  className="rounded-full border px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.32em]"
                  style={{
                    borderColor: `${brandAccentColor}66`,
                    backgroundColor: `${brandAccentColor}16`,
                    color: '#fff7ed',
                  }}
                >
                  Task 23 Landing Page
                </span>
                <span className="rounded-full border border-white/10 bg-white/8 px-4 py-2 text-xs uppercase tracking-[0.28em] text-slate-200">
                  AI Marketing OS
                </span>
              </div>

              <h1
                className="mt-6 max-w-4xl text-5xl font-semibold leading-[1.02] text-white md:text-6xl"
                style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
              >
                Launch a white-label agency operating system that closes leads,
                runs campaigns, and automates follow-up from one screen.
              </h1>

              <p className="mt-6 max-w-2xl text-base leading-8 text-slate-200 md:text-lg">
                SkyClick Agency OS combines CRM, ad tracking, AI copilots,
                automations, billing, marketplace tools, and client-facing
                branding into one conversion-first SaaS experience.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href="#billing"
                  className="rounded-full px-6 py-3 text-sm font-semibold text-slate-950 transition hover:scale-[1.01]"
                  style={{ backgroundColor: brandAccentColor }}
                >
                  Start Subscription Flow
                </a>
                <a
                  href="#workspace"
                  className="rounded-full border border-white/15 bg-white/8 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/12"
                >
                  Explore Product Demo
                </a>
              </div>

              <div className="mt-10 grid gap-4 md:grid-cols-3">
                {landingStats.map((item) => (
                  <div key={item.label} className="rounded-[1.6rem] border border-white/10 bg-white/8 p-4 backdrop-blur-sm">
                    <p className="text-xs uppercase tracking-[0.22em] text-slate-300">{item.label}</p>
                    <p className="mt-3 text-3xl font-semibold text-white">{item.value}</p>
                    <p className="mt-2 text-sm leading-6 text-slate-300">{item.detail}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-4">
              <div className="rounded-[2rem] border border-white/10 bg-slate-950/45 p-5 backdrop-blur-sm">
                <p className="text-xs uppercase tracking-[0.25em] text-slate-300">Why it converts</p>
                <div className="mt-5 space-y-3">
                  {landingPillars.map((pillar) => (
                    <div key={pillar} className="flex items-start gap-3 rounded-2xl border border-white/8 bg-white/6 p-4">
                      <div
                        className="mt-1 h-3 w-3 rounded-full"
                        style={{ backgroundColor: brandAccentColor }}
                      />
                      <p className="text-sm leading-7 text-slate-100">{pillar}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-[2rem] border border-white/10 bg-slate-950/45 p-5 backdrop-blur-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-[0.25em] text-slate-300">Launch snapshot</p>
                    <h2 className="mt-2 text-2xl font-semibold text-white">Built to sell from day one</h2>
                  </div>
                  <div
                    className="rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.28em] text-slate-950"
                    style={{ backgroundColor: brandAccentColor }}
                  >
                    Ready
                  </div>
                </div>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-white/8 bg-white/6 p-4">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-300">Offer</p>
                    <p className="mt-2 text-lg font-semibold text-white">Agency OS in one subscription</p>
                  </div>
                  <div className="rounded-2xl border border-white/8 bg-white/6 p-4">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-300">Proof</p>
                    <p className="mt-2 text-lg font-semibold text-white">{campaigns.length} campaigns and live CRM data</p>
                  </div>
                  <div className="rounded-2xl border border-white/8 bg-white/6 p-4">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-300">Positioning</p>
                    <p className="mt-2 text-lg font-semibold text-white">White-label SaaS for modern growth teams</p>
                  </div>
                  <div className="rounded-2xl border border-white/8 bg-white/6 p-4">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-300">Outcome</p>
                    <p className="mt-2 text-lg font-semibold text-white">More retained clients and faster internal ops</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-4 border-t border-white/10 px-6 py-8 md:px-10 lg:grid-cols-[1fr_1fr]">
            <div className="grid gap-4 md:grid-cols-2">
              {landingTestimonials.map((item) => (
                <blockquote key={item.author} className="rounded-[1.75rem] border border-white/10 bg-white/8 p-5">
                  <p className="text-base leading-8 text-slate-100">"{item.quote}"</p>
                  <footer className="mt-4 text-sm text-slate-300">
                    {item.author}
                    <span className="block text-slate-400">{item.role}</span>
                  </footer>
                </blockquote>
              ))}
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {landingPlans.map((plan) => (
                <div key={plan.name} className="rounded-[1.75rem] border border-white/10 bg-slate-950/45 p-5">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{plan.name}</p>
                  <p className="mt-3 text-4xl font-semibold text-white">{plan.price}</p>
                  <p className="mt-2 text-sm leading-6 text-slate-300">{plan.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="analytics" className="rounded-[2rem] border border-white/10 bg-slate-950/55 p-6">
          <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
            <div>
              <div className="inline-flex rounded-full border border-sky-300/25 bg-sky-400/10 px-4 py-2 text-xs uppercase tracking-[0.3em] text-sky-200">
                Task 24 Analytics System
              </div>
              <h2 className="mt-4 text-3xl font-semibold text-white">
                Usage tracking across the workspace
              </h2>
              <p className="mt-3 max-w-xl text-slate-300">
                Monitor product usage, surface high-frequency actions, and keep a recent activity feed for each isolated workspace.
              </p>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <MetricCard label="Total Events" value={String(analyticsTotals.totalEvents || 0)} />
                <MetricCard label="Unique Actions" value={String(analyticsTotals.uniqueEvents || 0)} />
                <MetricCard
                  label="Workspace"
                  value={analyticsSummary?.workspace?.name || currentWorkspace?.name || 'No workspace'}
                />
                <MetricCard
                  label="Status"
                  value={isLoadingAnalytics ? 'Refreshing' : 'Tracking Enabled'}
                />
              </div>
            </div>

            <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.04] p-5">
              <p className="text-sm text-slate-400">Most frequent events</p>
              <div className="mt-4 space-y-3">
                {analyticsSummary?.topEvents?.length ? (
                  analyticsSummary.topEvents.map((event) => (
                    <div key={event.eventName} className="flex items-center justify-between rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3">
                      <div>
                        <p className="text-sm font-semibold text-white">{event.eventName}</p>
                        <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Tracked action</p>
                      </div>
                      <span className="rounded-full bg-sky-400/15 px-3 py-1 text-sm font-semibold text-sky-200">
                        {event.total}
                      </span>
                    </div>
                  ))
                ) : (
                  <EmptyState label="No analytics events yet for this workspace" />
                )}
              </div>
            </div>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
            <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.04] p-5">
              <p className="text-sm text-slate-400">Event types</p>
              <div className="mt-4 space-y-3">
                {analyticsSummary?.eventTypes?.length ? (
                  analyticsSummary.eventTypes.map((eventType) => (
                    <div key={eventType.eventType} className="rounded-2xl border border-white/10 bg-slate-950/70 p-4">
                      <div className="flex items-center justify-between gap-4">
                        <p className="text-sm font-semibold text-white">{eventType.eventType}</p>
                        <span className="text-sm text-slate-300">{eventType.total}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <EmptyState label="No event type data yet" />
                )}
              </div>
            </div>

            <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.04] p-5">
              <p className="text-sm text-slate-400">Recent activity</p>
              <div className="mt-4 space-y-3">
                {analyticsSummary?.recentEvents?.length ? (
                  analyticsSummary.recentEvents.map((event) => (
                    <div key={event.id} className="rounded-2xl border border-white/10 bg-slate-950/70 p-4">
                      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                        <div>
                          <p className="text-sm font-semibold text-white">{event.eventName}</p>
                          <p className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">
                            {event.eventType} • {event.actor || 'dashboard'}
                          </p>
                        </div>
                        <p className="text-xs text-slate-400">
                          {new Date(event.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <EmptyState label="No recent analytics events yet" />
                )}
              </div>
            </div>
          </div>
        </section>

        <section
          id="workspace"
          className="rounded-[2rem] border bg-slate-950/55 p-6"
          style={{ borderColor: `${brandAccentColor}44` }}
        >
          <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
            <div>
              <div
                className="inline-flex rounded-full border px-4 py-2 text-xs uppercase tracking-[0.3em]"
                style={{
                  borderColor: `${brandAccentColor}55`,
                  backgroundColor: `${brandAccentColor}18`,
                  color: brandAccentColor,
                }}
              >
                Task 18 Multi-Tenant System
              </div>
              <h2 className="mt-4 text-3xl font-semibold text-white">
                {currentWorkspace?.name || 'SkyClick Agency OS'}
              </h2>
              <p className="mt-3 max-w-xl text-slate-300">
                {currentWorkspace?.customDomain ||
                  'Switch between workspaces to isolate leads, campaigns, follow-ups, autopilot logs, and ad integration data for each agency independently.'}
              </p>
            </div>

            <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.04] p-5">
              <div className="grid gap-3 md:grid-cols-[1fr_auto]">
                <label className="flex flex-col gap-2 text-sm text-slate-300">
                  <span>Active workspace</span>
                  <select
                    value={currentWorkspaceId}
                    onChange={(event) => setCurrentWorkspaceId(event.target.value)}
                    className="rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-white outline-none"
                  >
                    {workspaces.map((workspace) => (
                      <option key={workspace.id} value={workspace.id}>
                        {workspace.name}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="rounded-2xl border border-white/10 bg-slate-950/70 p-4 text-sm text-slate-300">
                  {workspaces.length} workspaces
                </div>
              </div>

              <form onSubmit={createWorkspace} className="mt-4 grid gap-3 md:grid-cols-[1fr_auto]">
                <Field
                  label="New workspace"
                  value={newWorkspaceName}
                  onChange={setNewWorkspaceName}
                  placeholder="Cairo Agency"
                />
                <button
                  type="submit"
                  className="self-end rounded-2xl bg-emerald-400 px-5 py-3 font-semibold text-slate-950 transition hover:bg-emerald-300"
                >
                  Create Workspace
                </button>
              </form>
            </div>
          </div>
        </section>

        <section
          id="branding"
          className="rounded-[2rem] border bg-slate-950/55 p-6"
          style={{ borderColor: `${brandAccentColor}44` }}
        >
          <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
            <div>
              <div
                className="inline-flex rounded-full border px-4 py-2 text-xs uppercase tracking-[0.3em]"
                style={{
                  borderColor: `${brandAccentColor}55`,
                  backgroundColor: `${brandAccentColor}18`,
                  color: brandAccentColor,
                }}
              >
                Task 22 Branding System
              </div>
              <h2 className="mt-4 text-3xl font-semibold text-white">
                Custom SaaS branding per workspace
              </h2>
              <p className="mt-3 max-w-xl text-slate-300">
                Each agency can now keep its own logo, color system, and custom domain across the dashboard.
              </p>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <MetricCard label="Workspace" value={currentWorkspace?.name || 'No workspace'} />
                <MetricCard label="Domain" value={brandingForm.customDomain || 'Not set'} />
                <MetricCard label="Primary" value={brandPrimaryColor} />
                <MetricCard label="Accent" value={brandAccentColor} />
              </div>
            </div>

            <div className="grid gap-4">
              <form onSubmit={saveBranding} className="rounded-[1.75rem] border border-white/10 bg-white/[0.04] p-5">
                <div className="grid gap-4">
                  <Field
                    label="Logo URL"
                    value={brandingForm.logoUrl}
                    onChange={(value) =>
                      setBrandingForm((current) => ({ ...current, logoUrl: value }))
                    }
                    placeholder="https://example.com/logo.png"
                  />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <ColorField
                      label="Primary Color"
                      value={brandingForm.brandPrimaryColor}
                      onChange={(value) =>
                        setBrandingForm((current) => ({ ...current, brandPrimaryColor: value }))
                      }
                    />
                    <ColorField
                      label="Accent Color"
                      value={brandingForm.brandAccentColor}
                      onChange={(value) =>
                        setBrandingForm((current) => ({ ...current, brandAccentColor: value }))
                      }
                    />
                  </div>
                  <Field
                    label="Custom Domain"
                    value={brandingForm.customDomain}
                    onChange={(value) =>
                      setBrandingForm((current) => ({ ...current, customDomain: value }))
                    }
                    placeholder="app.agencyname.com"
                  />
                  <button
                    type="submit"
                    disabled={!currentWorkspaceId || isSavingBranding}
                    className="rounded-2xl px-5 py-3 font-semibold text-slate-950 transition hover:opacity-90 disabled:opacity-60"
                    style={{ backgroundColor: brandAccentColor }}
                  >
                    {isSavingBranding ? 'Saving Branding...' : 'Save Branding'}
                  </button>
                </div>
              </form>

              <div className="overflow-hidden rounded-[1.75rem] border border-white/10">
                <div
                  className="p-5"
                  style={{
                    background: `linear-gradient(140deg, ${brandPrimaryColor}, ${brandAccentColor})`,
                  }}
                >
                  <div className="rounded-[1.5rem] bg-slate-950/35 p-6 backdrop-blur-sm">
                    <div className="flex items-center gap-4">
                      {brandingForm.logoUrl ? (
                        <img
                          src={brandingForm.logoUrl}
                          alt="Workspace logo"
                          className="h-16 w-16 rounded-2xl object-cover ring-1 ring-white/15"
                        />
                      ) : (
                        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15 text-xl font-semibold text-white">
                          {(currentWorkspace?.name || 'SC').slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <p className="text-xs uppercase tracking-[0.25em] text-slate-100/80">
                          White-label Preview
                        </p>
                        <h3 className="mt-2 text-2xl font-semibold text-white">
                          {currentWorkspace?.name || 'Agency Workspace'}
                        </h3>
                        <p className="mt-1 text-sm text-slate-100">
                          {brandingForm.customDomain || 'custom-domain.preview'}
                        </p>
                      </div>
                    </div>
                    <div className="mt-6 grid gap-3 sm:grid-cols-3">
                      <div className="rounded-2xl bg-white/10 p-4">
                        <p className="text-xs uppercase tracking-[0.2em] text-slate-100/75">Brand</p>
                        <p className="mt-2 text-lg font-semibold text-white">Agency-owned interface</p>
                      </div>
                      <div className="rounded-2xl bg-white/10 p-4">
                        <p className="text-xs uppercase tracking-[0.2em] text-slate-100/75">Client</p>
                        <p className="mt-2 text-lg font-semibold text-white">Consistent customer-facing identity</p>
                      </div>
                      <div className="rounded-2xl bg-white/10 p-4">
                        <p className="text-xs uppercase tracking-[0.2em] text-slate-100/75">Domain</p>
                        <p className="mt-2 text-lg font-semibold text-white">Ready for mapped branded URL</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="billing" className="rounded-[2rem] border border-white/10 bg-slate-950/55 p-6">
          <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <div className="inline-flex rounded-full border border-amber-300/25 bg-amber-400/10 px-4 py-2 text-xs uppercase tracking-[0.3em] text-amber-200">
                Task 19 Stripe Billing
              </div>
              <h2 className="mt-4 text-3xl font-semibold text-white">
                Subscription billing for every workspace
              </h2>
              <p className="mt-3 max-w-xl text-slate-300">
                Each workspace now carries its own plan, subscription status,
                checkout flow, and customer portal session. Live Stripe works
                when keys are set, while mock mode keeps development usable now.
              </p>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <MetricCard
                  label="Billing Mode"
                  value={billingStatus?.mode || 'mock'}
                />
                <MetricCard
                  label="Plan"
                  value={billingStatus?.workspace?.currentPlan || 'STARTER'}
                />
                <MetricCard
                  label="Subscription"
                  value={billingStatus?.workspace?.subscriptionStatus || 'inactive'}
                />
                <MetricCard
                  label="Stripe Config"
                  value={billingStatus?.configured ? 'Ready' : 'Mock'}
                />
              </div>
            </div>

            <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.04] p-5">
              <p className="text-sm text-slate-400">Plans</p>
              <div className="mt-4 grid gap-3 md:grid-cols-3">
                {(billingStatus?.plans || []).map((plan) => (
                  <article
                    key={plan.key}
                    className="rounded-2xl border border-white/10 bg-slate-950/70 p-4"
                  >
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
                      {plan.key}
                    </p>
                    <h3 className="mt-2 text-xl font-semibold text-white">
                      {plan.name}
                    </h3>
                    <p className="mt-2 text-sm text-slate-300">
                      ${(plan.amount / 100).toFixed(0)}/mo
                    </p>
                    <button
                      type="button"
                      onClick={() => startBillingCheckout(plan.key)}
                      disabled={isCreatingCheckout}
                      className="mt-4 w-full rounded-2xl bg-amber-400 px-4 py-3 font-semibold text-slate-950 transition hover:bg-amber-300 disabled:opacity-70"
                    >
                      {isCreatingCheckout ? 'Preparing...' : `Choose ${plan.name}`}
                    </button>
                  </article>
                ))}
              </div>
              <button
                type="button"
                onClick={openBillingPortal}
                disabled={isOpeningPortal}
                className="mt-4 w-full rounded-2xl border border-white/10 px-4 py-3 font-semibold text-white transition hover:bg-white/5 disabled:opacity-70"
              >
                {isOpeningPortal ? 'Opening Portal...' : 'Open Billing Portal'}
              </button>
              <div className="mt-4 rounded-2xl border border-white/10 bg-slate-950/70 p-4 text-sm leading-7 text-slate-300">
                {billingResult || 'Choose a plan to start checkout or open the customer portal.'}
              </div>
            </div>
          </div>
        </section>

        <section id="marketplace" className="rounded-[2rem] border border-white/10 bg-slate-950/55 p-6">
          <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
            <div>
              <div className="inline-flex rounded-full border border-pink-300/25 bg-pink-400/10 px-4 py-2 text-xs uppercase tracking-[0.3em] text-pink-200">
                Task 20 Lead Marketplace
              </div>
              <h2 className="mt-4 text-3xl font-semibold text-white">
                Buy and sell leads between workspaces
              </h2>
              <p className="mt-3 max-w-xl text-slate-300">
                List leads for sale, purchase leads from other agencies, and
                track commission on every marketplace transaction.
              </p>

              <form onSubmit={createMarketplaceListing} className="mt-6 rounded-[1.75rem] border border-white/10 bg-white/[0.04] p-5">
                <p className="text-sm text-slate-400">Create listing</p>
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  <label className="flex flex-col gap-2 text-sm text-slate-300">
                    <span>Lead</span>
                    <select
                      value={marketplaceForm.leadId}
                      onChange={(event) =>
                        setMarketplaceForm((current) => ({
                          ...current,
                          leadId: event.target.value,
                        }))
                      }
                      className="rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-white outline-none"
                    >
                      <option value="">Select lead</option>
                      {leads.map((lead) => (
                        <option key={lead.id} value={lead.id}>
                          {lead.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <Field
                    label="Listing title"
                    value={marketplaceForm.title}
                    onChange={(value) =>
                      setMarketplaceForm((current) => ({ ...current, title: value }))
                    }
                    placeholder="Qualified roofing lead"
                  />
                  <Field
                    label="Price"
                    value={marketplaceForm.price}
                    onChange={(value) =>
                      setMarketplaceForm((current) => ({ ...current, price: value }))
                    }
                    placeholder="150"
                    type="number"
                  />
                  <Field
                    label="Commission %"
                    value={marketplaceForm.commissionRate}
                    onChange={(value) =>
                      setMarketplaceForm((current) => ({
                        ...current,
                        commissionRate: value,
                      }))
                    }
                    placeholder="10"
                    type="number"
                  />
                </div>
                <label className="mt-3 flex flex-col gap-2 text-sm text-slate-300">
                  <span>Description</span>
                  <textarea
                    value={marketplaceForm.description}
                    onChange={(event) =>
                      setMarketplaceForm((current) => ({
                        ...current,
                        description: event.target.value,
                      }))
                    }
                    className="min-h-24 rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-white outline-none"
                    placeholder="Tell buyers why this lead is valuable."
                  />
                </label>
                <button
                  type="submit"
                  disabled={isCreatingListing}
                  className="mt-4 w-full rounded-2xl bg-pink-400 px-4 py-3 font-semibold text-slate-950 transition hover:bg-pink-300 disabled:opacity-70"
                >
                  {isCreatingListing ? 'Listing Lead...' : 'List Lead For Sale'}
                </button>
                <div className="mt-4 rounded-2xl border border-white/10 bg-slate-950/70 p-4 text-sm leading-7 text-slate-300">
                  {marketplaceResult || 'Create a listing or buy a lead from another workspace.'}
                </div>
              </form>
            </div>

            <div className="space-y-4">
              <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.04] p-5">
                <p className="text-sm text-slate-400">Available listings</p>
                <div className="mt-4 space-y-3">
                  {marketplaceListings.length ? (
                    marketplaceListings.map((listing) => (
                      <article
                        key={listing.id}
                        className="rounded-2xl border border-white/10 bg-slate-950/70 p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="text-lg font-semibold text-white">
                              {listing.title}
                            </h3>
                            <p className="mt-1 text-sm text-slate-400">
                              Seller: {listing.workspace?.name || 'Unknown workspace'}
                            </p>
                          </div>
                          <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-slate-300">
                            ${listing.price}
                          </span>
                        </div>
                        <div className="mt-3 text-sm leading-7 text-slate-300">
                          <p>{listing.description || 'No description provided.'}</p>
                          <p>Lead: {listing.lead?.name}</p>
                          <p>Commission: {listing.commissionRate}%</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => buyMarketplaceLead(listing.id)}
                          disabled={buyingListingId === listing.id}
                          className="mt-4 w-full rounded-2xl bg-emerald-400 px-4 py-3 font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:opacity-70"
                        >
                          {buyingListingId === listing.id ? 'Purchasing...' : 'Buy Lead'}
                        </button>
                      </article>
                    ))
                  ) : (
                    <EmptyState label="No marketplace listings available for this workspace" />
                  )}
                </div>
              </div>

              <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.04] p-5">
                <p className="text-sm text-slate-400">My listings</p>
                <div className="mt-4 space-y-3">
                  {myMarketplaceListings.length ? (
                    myMarketplaceListings.map((listing) => (
                      <article
                        key={listing.id}
                        className="rounded-2xl border border-white/10 bg-slate-950/70 p-4 text-sm leading-7 text-slate-300"
                      >
                        <p className="font-semibold text-white">{listing.title}</p>
                        <p>Status: {listing.status}</p>
                        <p>Price: ${listing.price}</p>
                      </article>
                    ))
                  ) : (
                    <EmptyState label="You have not listed any leads yet" />
                  )}
                </div>
              </div>

              <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.04] p-5">
                <p className="text-sm text-slate-400">Purchases and commission</p>
                <div className="mt-4 space-y-3">
                  {marketplacePurchases.length ? (
                    marketplacePurchases.map((purchase) => (
                      <article
                        key={purchase.id}
                        className="rounded-2xl border border-white/10 bg-slate-950/70 p-4 text-sm leading-7 text-slate-300"
                      >
                        <p className="font-semibold text-white">
                          {purchase.lead?.name || `Lead #${purchase.leadId}`}
                        </p>
                        <p>Price: ${purchase.price}</p>
                        <p>Commission: ${purchase.commissionAmount}</p>
                        <p>{new Date(purchase.purchasedAt).toLocaleString()}</p>
                      </article>
                    ))
                  ) : (
                    <EmptyState label="No marketplace purchases yet" />
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="funnels" className="rounded-[2rem] border border-white/10 bg-slate-950/55 p-6">
          <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <div className="inline-flex rounded-full border border-cyan-300/25 bg-cyan-400/10 px-4 py-2 text-xs uppercase tracking-[0.3em] text-cyan-200">
                Task 21 Funnel Builder
              </div>
              <h2 className="mt-4 text-3xl font-semibold text-white">
                Visual funnel builder for forms, actions, AI, and WhatsApp
              </h2>
              <p className="mt-3 max-w-xl text-slate-300">
                Create funnels visually, arrange steps in order, and save the
                workflow to your workspace for later execution.
              </p>

              <form onSubmit={createFunnel} className="mt-6 rounded-[1.75rem] border border-white/10 bg-white/[0.04] p-5">
                <div className="grid gap-3">
                  <Field
                    label="Funnel name"
                    value={funnelForm.name}
                    onChange={(value) =>
                      setFunnelForm((current) => ({ ...current, name: value }))
                    }
                    placeholder="Lead qualification flow"
                  />
                  <label className="flex flex-col gap-2 text-sm text-slate-300">
                    <span>Description</span>
                    <textarea
                      value={funnelForm.description}
                      onChange={(event) =>
                        setFunnelForm((current) => ({
                          ...current,
                          description: event.target.value,
                        }))
                      }
                      placeholder="Explain what this funnel should automate."
                      className="min-h-24 rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-white outline-none"
                    />
                  </label>
                </div>
                <button
                  type="submit"
                  disabled={isCreatingFunnel}
                  className="mt-4 w-full rounded-2xl bg-cyan-400 px-4 py-3 font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:opacity-70"
                >
                  {isCreatingFunnel ? 'Creating Funnel...' : 'Create Funnel'}
                </button>
              </form>

              <div className="mt-6 rounded-[1.75rem] border border-white/10 bg-white/[0.04] p-5">
                <p className="text-sm text-slate-400">Funnels</p>
                <div className="mt-4 space-y-3">
                  {funnels.length ? (
                    funnels.map((funnel) => (
                      <button
                        key={funnel.id}
                        type="button"
                        onClick={() => setSelectedFunnelId(funnel.id)}
                        className={`w-full rounded-2xl border px-4 py-4 text-left transition ${
                          selectedFunnelId === funnel.id
                            ? 'border-cyan-300/40 bg-cyan-400/10'
                            : 'border-white/10 bg-slate-950/70'
                        }`}
                      >
                        <p className="font-semibold text-white">{funnel.name}</p>
                        <p className="mt-1 text-sm text-slate-400">
                          {funnel.steps?.length || 0} steps · {funnel.status}
                        </p>
                      </button>
                    ))
                  ) : (
                    <EmptyState label="Create your first funnel to start building visually" />
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.04] p-5">
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div>
                  <p className="text-sm text-slate-400">Builder canvas</p>
                  <h3 className="mt-2 text-2xl font-semibold text-white">
                    {selectedFunnel?.name || 'Select a funnel'}
                  </h3>
                  <p className="mt-2 max-w-2xl text-sm text-slate-300">
                    {selectedFunnel?.description ||
                      'Choose a funnel from the left or create a new one.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={saveFunnel}
                  disabled={!selectedFunnel || isSavingFunnel}
                  className="rounded-2xl bg-emerald-400 px-5 py-3 font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:opacity-70"
                >
                  {isSavingFunnel ? 'Saving...' : 'Save Funnel'}
                </button>
              </div>

              <div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                {funnelStepTemplates.map((template) => (
                  <button
                    key={template.type}
                    type="button"
                    onClick={() => addFunnelStep(template)}
                    disabled={!selectedFunnel}
                    className="rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-4 text-left transition hover:border-cyan-300/40 disabled:opacity-60"
                  >
                    <p className="text-xs uppercase tracking-[0.2em] text-cyan-200">
                      {template.type.replace('_', ' ')}
                    </p>
                    <p className="mt-2 font-semibold text-white">{template.title}</p>
                    <p className="mt-2 text-sm text-slate-400">{template.description}</p>
                  </button>
                ))}
              </div>

              <div className="mt-6 space-y-4">
                {selectedFunnel?.steps?.length ? (
                  selectedFunnel.steps.map((step, index) => (
                    <article
                      key={step.id}
                      className="rounded-3xl border border-white/10 bg-slate-950/70 p-5"
                    >
                      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                        <div>
                          <p className="text-xs uppercase tracking-[0.2em] text-cyan-200">
                            Step {index + 1} · {step.type}
                          </p>
                          <div className="mt-3 grid gap-3 md:grid-cols-2">
                            <Field
                              label="Title"
                              value={step.title}
                              onChange={(value) => updateFunnelStep(index, 'title', value)}
                              placeholder="Step title"
                            />
                            <Field
                              label="Description"
                              value={step.description || ''}
                              onChange={(value) =>
                                updateFunnelStep(index, 'description', value)
                              }
                              placeholder="What this step does"
                            />
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => moveFunnelStep(index, -1)}
                            className="rounded-full border border-white/10 px-3 py-1 text-xs text-slate-300"
                          >
                            Up
                          </button>
                          <button
                            type="button"
                            onClick={() => moveFunnelStep(index, 1)}
                            className="rounded-full border border-white/10 px-3 py-1 text-xs text-slate-300"
                          >
                            Down
                          </button>
                          <button
                            type="button"
                            onClick={() => removeFunnelStep(index)}
                            className="rounded-full border border-rose-300/20 bg-rose-400/10 px-3 py-1 text-xs text-rose-200"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </article>
                  ))
                ) : (
                  <EmptyState label="Add form, action, AI, or WhatsApp steps to build this funnel" />
                )}
              </div>
            </div>
          </div>
        </section>

        <section id="dashboard" className="rounded-[2rem] border border-white/10 bg-slate-950/55 p-6">
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
              <div>
                <div className="inline-flex rounded-full border border-sky-300/25 bg-sky-400/10 px-4 py-2 text-xs uppercase tracking-[0.3em] text-sky-200">
                  Task 6 Dashboard KPIs
                </div>
                <h2 className="mt-4 text-3xl font-semibold text-white md:text-5xl">
                  Live analytics dashboard for campaign performance.
                </h2>
                <p className="mt-3 max-w-2xl text-slate-300">
                  Revenue, spend, ROI, and CPL are summarized here with simple
                  visual charts powered by your campaign data.
                </p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <StatCard label="Revenue" value={`$${totalRevenue.toLocaleString()}`} />
              <StatCard label="Spend" value={`$${totalSpend.toLocaleString()}`} />
              <StatCard label="ROI" value={`${overallRoi}%`} />
              <StatCard label="CPL" value={`$${overallCpl}`} />
            </div>

            <div className="grid gap-4 xl:grid-cols-2">
              <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.04] p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-[0.25em] text-slate-500">
                      Revenue vs Spend
                    </p>
                    <h3 className="mt-2 text-xl font-semibold text-white">
                      Campaign comparison chart
                    </h3>
                  </div>
                </div>
                <div className="mt-6 space-y-4">
                  {campaigns.length ? (
                    campaigns.map((campaign) => (
                      <div key={campaign.id} className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-slate-200">{campaign.name}</span>
                          <span className="text-slate-500">
                            ${campaign.revenue.toLocaleString()} / ${campaign.spend.toLocaleString()}
                          </span>
                        </div>
                        <div className="space-y-2">
                          <div className="h-3 overflow-hidden rounded-full bg-slate-900">
                            <div
                              className="h-full rounded-full bg-emerald-400"
                              style={{
                                width: `${Math.max((campaign.revenue / maxRevenue) * 100, 6)}%`,
                              }}
                            />
                          </div>
                          <div className="h-3 overflow-hidden rounded-full bg-slate-900">
                            <div
                              className="h-full rounded-full bg-sky-400"
                              style={{
                                width: `${Math.max((campaign.spend / maxSpend) * 100, 6)}%`,
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <EmptyState label="Add campaigns to populate the chart" />
                  )}
                </div>
              </div>

              <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.04] p-5">
                <p className="text-xs uppercase tracking-[0.25em] text-slate-500">
                  ROI and CPL
                </p>
                <h3 className="mt-2 text-xl font-semibold text-white">
                  Efficiency by campaign
                </h3>
                <div className="mt-6 space-y-3">
                  {campaigns.length ? (
                    campaigns.map((campaign) => (
                      <div
                        key={campaign.id}
                        className="grid gap-3 rounded-2xl border border-white/10 bg-slate-950/60 p-4 sm:grid-cols-3"
                      >
                        <div>
                          <p className="text-sm text-slate-400">Campaign</p>
                          <p className="mt-1 font-semibold text-white">
                            {campaign.name}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-slate-400">ROI</p>
                          <p className="mt-1 text-lg font-semibold text-emerald-300">
                            {campaign.metrics.roi}%
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-slate-400">CPL</p>
                          <p className="mt-1 text-lg font-semibold text-sky-300">
                            ${campaign.metrics.cpl}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <EmptyState label="Add campaigns to populate the dashboard" />
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="crm" className="grid gap-6 rounded-[2rem] border border-white/10 bg-slate-950/55 p-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-5">
            <div className="inline-flex rounded-full border border-emerald-300/25 bg-emerald-400/10 px-4 py-2 text-xs uppercase tracking-[0.3em] text-emerald-200">
              Tasks 3-6 CRM + Campaigns + KPIs
            </div>
            <h1 className="max-w-3xl text-4xl font-semibold leading-tight md:text-6xl">
              Track campaign performance and pipeline momentum together.
            </h1>
            <div className="grid gap-3 sm:grid-cols-3">
              <StatCard label="Pipeline Value" value={`$${totalPipelineValue.toLocaleString()}`} />
              <StatCard label="Total Spend" value={`$${totalSpend.toLocaleString()}`} />
              <StatCard label="Revenue" value={`$${totalRevenue.toLocaleString()}`} />
            </div>
            <div className="grid gap-3 md:grid-cols-[1.2fr_0.8fr]">
              <Field label="Search leads" value={searchTerm} onChange={setSearchTerm} placeholder="Search leads" />
              <label className="flex flex-col gap-2 text-sm text-slate-300">
                <span>Status filter</span>
                <select
                  value={activeStageFilter}
                  onChange={(event) => setActiveStageFilter(event.target.value)}
                  className="rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-white outline-none"
                >
                  <option value="ALL">All statuses</option>
                  {stages.map((stage) => (
                    <option key={stage.key} value={stage.key}>
                      {stage.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="grid gap-4">
            <FormCard title="Add Lead" onSubmit={createLead} submitLabel="Create Lead">
              <div className="grid gap-3 md:grid-cols-2">
                <Field label="Name" value={leadForm.name} onChange={(value) => setLeadForm((current) => ({ ...current, name: value }))} placeholder="Lead name" />
                <Field label="Phone" value={leadForm.phone} onChange={(value) => setLeadForm((current) => ({ ...current, phone: value }))} placeholder="Phone" />
                <Field label="Email" value={leadForm.email} onChange={(value) => setLeadForm((current) => ({ ...current, email: value }))} placeholder="Email" />
                <Field label="Source" value={leadForm.source} onChange={(value) => setLeadForm((current) => ({ ...current, source: value }))} placeholder="Meta Ads" />
                <Field label="Deal Value" type="number" value={leadForm.dealValue} onChange={(value) => setLeadForm((current) => ({ ...current, dealValue: value }))} placeholder="2500" />
              </div>
            </FormCard>

            <FormCard title="Add Campaign" onSubmit={createCampaign} submitLabel="Create Campaign">
              <div className="grid gap-3 md:grid-cols-2">
                <Field label="Name" value={campaignForm.name} onChange={(value) => setCampaignForm((current) => ({ ...current, name: value }))} placeholder="Campaign name" />
                <Field label="Platform" value={campaignForm.platform} onChange={(value) => setCampaignForm((current) => ({ ...current, platform: value }))} placeholder="Meta Ads" />
                <Field label="Spend" type="number" value={campaignForm.spend} onChange={(value) => setCampaignForm((current) => ({ ...current, spend: value }))} placeholder="1200" />
                <Field label="Clicks" type="number" value={campaignForm.clicks} onChange={(value) => setCampaignForm((current) => ({ ...current, clicks: value }))} placeholder="340" />
                <Field label="Impressions" type="number" value={campaignForm.impressions} onChange={(value) => setCampaignForm((current) => ({ ...current, impressions: value }))} placeholder="25000" />
                <Field label="Leads" type="number" value={campaignForm.leads} onChange={(value) => setCampaignForm((current) => ({ ...current, leads: value }))} placeholder="27" />
                <Field label="Revenue" type="number" value={campaignForm.revenue} onChange={(value) => setCampaignForm((current) => ({ ...current, revenue: value }))} placeholder="4200" />
              </div>
            </FormCard>

            {error ? <p className="rounded-2xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-200">{error}</p> : null}
          </div>
        </section>

        <section className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
          <div className="overflow-x-auto pb-4">
            <div className="grid min-w-[1200px] gap-4 xl:min-w-0 xl:grid-cols-6">
              {stages.map((stage) => {
                const stageLeads = leads.filter((lead) => lead.stage === stage.key)
                return (
                  <div
                    key={stage.key}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={() => {
                      if (draggedLeadId) {
                        moveLeadToStage(draggedLeadId, stage.key)
                        setDraggedLeadId(null)
                      }
                    }}
                    className="flex min-h-[320px] flex-col rounded-[1.75rem] border border-white/10 bg-slate-950/55 p-4"
                  >
                    <p className="text-xs uppercase tracking-[0.25em] text-slate-500">{stage.label}</p>
                    <h3 className="mt-2 text-xl font-semibold text-white">{stageLeads.length} leads</h3>
                    <div className="mt-4 flex flex-1 flex-col gap-3">
                      {isLoadingLeads ? (
                        <EmptyState label="Loading leads..." />
                      ) : stageLeads.length ? (
                        stageLeads.map((lead) => (
                          <article
                            key={lead.id}
                            draggable
                            onDragStart={() => setDraggedLeadId(lead.id)}
                            onDragEnd={() => setDraggedLeadId(null)}
                            className="rounded-3xl border border-white/10 bg-white/[0.04] p-4"
                          >
                            <h4 className="text-lg font-semibold text-white">{lead.name}</h4>
                            <p className="mt-1 text-sm text-slate-400">{lead.source || 'No source yet'}</p>
                            <div className="mt-4 flex items-center justify-between text-sm">
                              <span className="rounded-full bg-slate-800 px-3 py-1 text-slate-300">
                                ${lead.dealValue?.toLocaleString() || 0}
                              </span>
                              <span className="text-slate-500">#{String(lead.id).padStart(3, '0')}</span>
                            </div>
                          </article>
                        ))
                      ) : (
                        <EmptyState label="Drop a lead here" />
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <section className="rounded-[1.75rem] border border-white/10 bg-slate-950/55 p-5">
            <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Campaign Metrics</p>
            <h2 className="mt-2 text-2xl font-semibold text-white">Auto-calculated KPIs</h2>
            <div className="mt-5 space-y-3">
              {isLoadingCampaigns ? (
                <EmptyState label="Loading campaigns..." />
              ) : campaigns.length ? (
                campaigns.map((campaign) => (
                  <article key={campaign.id} className="rounded-3xl border border-white/10 bg-white/[0.04] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-semibold text-white">{campaign.name}</h3>
                        <p className="mt-1 text-sm text-slate-400">{campaign.platform || 'Unknown platform'}</p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => analyzeCampaign(campaign)}
                          className="rounded-full border border-fuchsia-300/20 bg-fuchsia-400/10 px-3 py-1 text-xs text-fuchsia-200"
                        >
                          {loadingInsightId === campaign.id ? 'Analyzing...' : 'Analyze'}
                        </button>
                        <button
                          type="button"
                          onClick={() => decideCampaignAction(campaign)}
                          className="rounded-full border border-amber-300/20 bg-amber-400/10 px-3 py-1 text-xs text-amber-200"
                        >
                          {loadingDecisionId === campaign.id ? 'Deciding...' : 'Decision'}
                        </button>
                        <button type="button" onClick={() => deleteCampaign(campaign.id)} className="rounded-full border border-white/10 px-3 py-1 text-xs text-slate-300">
                          Delete
                        </button>
                      </div>
                    </div>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <MetricCard label="Spend" value={`$${campaign.spend.toLocaleString()}`} />
                      <MetricCard label="Revenue" value={`$${campaign.revenue.toLocaleString()}`} />
                      <MetricCard label="Clicks" value={campaign.clicks.toLocaleString()} />
                      <MetricCard label="Impressions" value={campaign.impressions.toLocaleString()} />
                      <MetricCard label="Leads" value={campaign.leads.toLocaleString()} />
                      <MetricCard label="CTR" value={`${campaign.metrics.ctr}%`} />
                      <MetricCard label="CPC" value={`$${campaign.metrics.cpc}`} />
                      <MetricCard label="CPL" value={`$${campaign.metrics.cpl}`} />
                      <MetricCard label="ROI" value={`${campaign.metrics.roi}%`} />
                      <MetricCard
                        label="Daily Budget"
                        value={`$${campaign.dailyBudget?.toLocaleString?.() ?? '0'}`}
                      />
                      <MetricCard label="Status" value={campaign.status || 'ACTIVE'} />
                    </div>
                    <div className="mt-4 rounded-2xl border border-white/10 bg-slate-950/70 p-4">
                      <p className="text-sm text-slate-400">AI insight</p>
                      <div className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-200">
                        {campaignInsights[campaign.id] ||
                          'Click Analyze to generate optimization recommendations for this campaign.'}
                      </div>
                    </div>
                    <div className="mt-4 rounded-2xl border border-white/10 bg-slate-950/70 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm text-slate-400">AI decision</p>
                        <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-slate-300">
                          {campaignDecisions[campaign.id]?.mode === 'ai' ? 'AI' : 'Rules'}
                        </span>
                      </div>
                      {campaignDecisions[campaign.id] ? (
                        <div className="mt-2 space-y-1 text-sm leading-7 text-slate-200">
                          <p>
                            Action:{' '}
                            <span className="font-semibold text-white">
                              {campaignDecisions[campaign.id].action}
                            </span>
                          </p>
                          <p>
                            Confidence:{' '}
                            <span className="font-semibold text-white">
                              {Math.round((campaignDecisions[campaign.id].confidence || 0) * 100)}%
                            </span>
                          </p>
                          <p>{campaignDecisions[campaign.id].rationale}</p>
                          <p className="text-slate-300">
                            Next step: {campaignDecisions[campaign.id].nextStep}
                          </p>
                        </div>
                      ) : (
                        <div className="mt-2 text-sm leading-7 text-slate-200">
                          Click Decision to generate one action: SCALE, PAUSE, or KEEP.
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => executeAutopilot(campaign)}
                      disabled={executingCampaignId === campaign.id}
                      className="mt-4 w-full rounded-2xl bg-emerald-400 px-4 py-3 font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:opacity-70"
                    >
                      {executingCampaignId === campaign.id
                        ? 'Executing Autopilot...'
                        : 'Execute Autopilot'}
                    </button>
                  </article>
                ))
              ) : (
                <EmptyState label="Add your first campaign to see metrics" />
              )}
            </div>
          </section>
        </section>

        <section id="autopilot" className="rounded-[2rem] border border-white/10 bg-slate-950/55 p-6">
          <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <div className="inline-flex rounded-full border border-emerald-300/25 bg-emerald-400/10 px-4 py-2 text-xs uppercase tracking-[0.3em] text-emerald-200">
                Task 17 Autopilot Execution
              </div>
              <h2 className="mt-4 text-3xl font-semibold text-white">
                Execute AI decisions and log every campaign action
              </h2>
              <p className="mt-3 max-w-xl text-slate-300">
                The autopilot can pause campaigns, increase budget on winning
                campaigns, or keep them unchanged while recording every action
                in an execution log for review.
              </p>
            </div>

            <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.04] p-5">
              <p className="text-sm text-slate-400">Recent autopilot actions</p>
              <div className="mt-4 space-y-3">
                {autopilotLogs.length ? (
                  autopilotLogs.map((log) => (
                    <article
                      key={log.id}
                      className="rounded-2xl border border-white/10 bg-slate-950/70 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-base font-semibold text-white">
                            {log.campaign?.name || `Campaign #${log.campaignId}`}
                          </h3>
                          <p className="mt-1 text-sm text-slate-400">
                            {log.action} · {new Date(log.executedAt).toLocaleString()}
                          </p>
                        </div>
                        <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-slate-300">
                          {Math.round((log.confidence || 0) * 100)}%
                        </span>
                      </div>
                      <div className="mt-3 text-sm leading-7 text-slate-300">
                        <p>{log.reason}</p>
                        <p>
                          Status: {log.previousStatus || 'ACTIVE'} to {log.newStatus || 'ACTIVE'}
                        </p>
                        <p>
                          Budget: ${log.previousBudget ?? 0} to ${log.newBudget ?? 0}
                        </p>
                      </div>
                    </article>
                  ))
                ) : (
                  <EmptyState label="No autopilot actions have been executed yet" />
                )}
              </div>
            </div>
          </div>
        </section>

        <section id="ai-tools" className="rounded-[2rem] border border-white/10 bg-slate-950/55 p-6">
          <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <div className="inline-flex rounded-full border border-fuchsia-300/25 bg-fuchsia-400/10 px-4 py-2 text-xs uppercase tracking-[0.3em] text-fuchsia-200">
                Task 7 AI Chat Assistant
              </div>
              <h2 className="mt-4 text-3xl font-semibold text-white">
                Marketing AI inside the dashboard
              </h2>
              <p className="mt-3 max-w-xl text-slate-300">
                Ask for campaign optimization, ad ideas, funnel suggestions, or
                lead follow-up messaging and get a direct response from OpenAI
                through the backend.
              </p>
              <div className="mt-6 rounded-3xl border border-white/10 bg-white/[0.04] p-4">
                <p className="text-sm text-slate-400">Example prompts</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {[
                    'Give me 3 Meta Ads optimization ideas',
                    'Write a short follow-up message for a qualified lead',
                    'Suggest a higher-converting offer for this campaign',
                  ].map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => setChatMessage(prompt)}
                      className="rounded-full border border-white/10 px-3 py-2 text-sm text-slate-300 transition hover:border-fuchsia-300/30 hover:text-fuchsia-200"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.04] p-5">
              <form onSubmit={sendChatMessage}>
                <label className="flex flex-col gap-2 text-sm text-slate-300">
                  <span>Your message</span>
                  <textarea
                    value={chatMessage}
                    onChange={(event) => setChatMessage(event.target.value)}
                    placeholder="How can I improve ROI on the Ramadan Lead Gen campaign?"
                    className="min-h-32 rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-white outline-none transition focus:border-fuchsia-300/40"
                  />
                </label>
                <button
                  type="submit"
                  disabled={isSendingChat}
                  className="mt-4 w-full rounded-2xl bg-fuchsia-400 px-4 py-3 font-semibold text-slate-950 transition hover:bg-fuchsia-300 disabled:opacity-70"
                >
                  {isSendingChat ? 'Sending...' : 'Ask SkyClick AI'}
                </button>
              </form>

              <div className="mt-5 rounded-3xl border border-white/10 bg-slate-950/70 p-4">
                <p className="text-sm text-slate-400">AI reply</p>
                <div className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-200">
                  {chatReply || 'Responses will appear here after you send a message.'}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="automation" className="rounded-[2rem] border border-white/10 bg-slate-950/55 p-6">
          <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <div className="inline-flex rounded-full border border-amber-300/25 bg-amber-400/10 px-4 py-2 text-xs uppercase tracking-[0.3em] text-amber-200">
                Task 9 AI Ads Generator
              </div>
              <h2 className="mt-4 text-3xl font-semibold text-white">
                Generate ad headlines and descriptions instantly
              </h2>
              <p className="mt-3 max-w-xl text-slate-300">
                Feed SkyClick AI your offer, audience, and platform, then get
                ready-to-use ad copy directly inside the dashboard.
              </p>
            </div>

            <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.04] p-5">
              <form onSubmit={generateAds}>
                <div className="grid gap-3 md:grid-cols-2">
                  <Field
                    label="Product or service"
                    value={adsForm.product}
                    onChange={(value) =>
                      setAdsForm((current) => ({ ...current, product: value }))
                    }
                    placeholder="Lead generation service"
                  />
                  <Field
                    label="Audience"
                    value={adsForm.audience}
                    onChange={(value) =>
                      setAdsForm((current) => ({ ...current, audience: value }))
                    }
                    placeholder="Business owners in Egypt"
                  />
                  <Field
                    label="Offer"
                    value={adsForm.offer}
                    onChange={(value) =>
                      setAdsForm((current) => ({ ...current, offer: value }))
                    }
                    placeholder="Free strategy call"
                  />
                  <Field
                    label="Platform"
                    value={adsForm.platform}
                    onChange={(value) =>
                      setAdsForm((current) => ({ ...current, platform: value }))
                    }
                    placeholder="Meta Ads"
                  />
                  <Field
                    label="Tone"
                    value={adsForm.tone}
                    onChange={(value) =>
                      setAdsForm((current) => ({ ...current, tone: value }))
                    }
                    placeholder="Urgent and persuasive"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isGeneratingAds}
                  className="mt-4 w-full rounded-2xl bg-amber-400 px-4 py-3 font-semibold text-slate-950 transition hover:bg-amber-300 disabled:opacity-70"
                >
                  {isGeneratingAds ? 'Generating...' : 'Generate Ads'}
                </button>
              </form>

              <div className="mt-5 rounded-3xl border border-white/10 bg-slate-950/70 p-4">
                <p className="text-sm text-slate-400">Generated copy</p>
                <div className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-200">
                  {adsResult || 'Headlines and descriptions will appear here.'}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-[2rem] border border-white/10 bg-slate-950/55 p-6">
          <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <div className="inline-flex rounded-full border border-emerald-300/25 bg-emerald-400/10 px-4 py-2 text-xs uppercase tracking-[0.3em] text-emerald-200">
                Task 10 WhatsApp Automation
              </div>
              <h2 className="mt-4 text-3xl font-semibold text-white">
                Webhook receiver with AI auto-reply flow
              </h2>
              <p className="mt-3 max-w-xl text-slate-300">
                The server is prepared to verify a WhatsApp webhook, receive
                inbound text messages, generate an AI reply, and send the
                response back through WhatsApp Cloud API.
              </p>
            </div>

            <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.04] p-5">
              <p className="text-sm text-slate-400">Automation status</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <MetricCard
                  label="Webhook Path"
                  value={whatsappStatus?.webhookPath || '/api/whatsapp/webhook'}
                />
                <MetricCard
                  label="WhatsApp Config"
                  value={whatsappStatus?.whatsappConfigured ? 'Ready' : 'Missing'}
                />
                <MetricCard
                  label="OpenAI Config"
                  value={whatsappStatus?.openaiConfigured ? 'Ready' : 'Missing'}
                />
                <MetricCard label="Mode" value="Auto Reply" />
              </div>
              <div className="mt-4 rounded-2xl border border-white/10 bg-slate-950/70 p-4 text-sm leading-7 text-slate-300">
                <p>Verification endpoint: <span className="text-white">GET /api/whatsapp/webhook</span></p>
                <p>Incoming webhook: <span className="text-white">POST /api/whatsapp/webhook</span></p>
                <p>Local status check: <span className="text-white">GET /api/whatsapp/status</span></p>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-[2rem] border border-white/10 bg-slate-950/55 p-6">
          <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <div className="inline-flex rounded-full border border-cyan-300/25 bg-cyan-400/10 px-4 py-2 text-xs uppercase tracking-[0.3em] text-cyan-200">
                Task 11 Voice AI Calling
              </div>
              <h2 className="mt-4 text-3xl font-semibold text-white">
                Launch AI-generated outbound voice calls
              </h2>
              <p className="mt-3 max-w-xl text-slate-300">
                Twilio places the call, OpenAI writes the script, and OpenAI TTS
                generates the spoken audio played to the lead.
              </p>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <MetricCard
                  label="Twilio Config"
                  value={voiceStatus?.twilioConfigured ? 'Ready' : 'Missing'}
                />
                <MetricCard
                  label="OpenAI Config"
                  value={voiceStatus?.openaiConfigured ? 'Ready' : 'Missing'}
                />
                <MetricCard
                  label="TTS Model"
                  value={voiceStatus?.ttsModel || 'gpt-4o-mini-tts'}
                />
                <MetricCard
                  label="TTS Voice"
                  value={voiceStatus?.ttsVoice || 'cedar'}
                />
              </div>
            </div>

            <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.04] p-5">
              <form onSubmit={startVoiceCall}>
                <div className="grid gap-3 md:grid-cols-2">
                  <Field
                    label="Lead phone"
                    value={voiceForm.to}
                    onChange={(value) =>
                      setVoiceForm((current) => ({ ...current, to: value }))
                    }
                    placeholder="+201001234567"
                  />
                  <Field
                    label="Lead name"
                    value={voiceForm.leadName}
                    onChange={(value) =>
                      setVoiceForm((current) => ({ ...current, leadName: value }))
                    }
                    placeholder="Ahmed"
                  />
                  <Field
                    label="Business name"
                    value={voiceForm.businessName}
                    onChange={(value) =>
                      setVoiceForm((current) => ({
                        ...current,
                        businessName: value,
                      }))
                    }
                    placeholder="SkyClick Agency"
                  />
                  <Field
                    label="Offer"
                    value={voiceForm.offer}
                    onChange={(value) =>
                      setVoiceForm((current) => ({ ...current, offer: value }))
                    }
                    placeholder="a free strategy call"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isStartingVoiceCall}
                  className="mt-4 w-full rounded-2xl bg-cyan-400 px-4 py-3 font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:opacity-70"
                >
                  {isStartingVoiceCall ? 'Starting Call...' : 'Start Voice Call'}
                </button>
              </form>

              <div className="mt-5 rounded-3xl border border-white/10 bg-slate-950/70 p-4">
                <p className="text-sm text-slate-400">Voice call result</p>
                <div className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-200">
                  {voiceResult ||
                    'Call status, generated script, and audio URL will appear here.'}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="integrations" className="rounded-[2rem] border border-white/10 bg-slate-950/55 p-6">
          <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <div className="inline-flex rounded-full border border-lime-300/25 bg-lime-400/10 px-4 py-2 text-xs uppercase tracking-[0.3em] text-lime-200">
                Task 12 Follow-up Engine
              </div>
              <h2 className="mt-4 text-3xl font-semibold text-white">
                Automatic reminders for leads with no response after 24h
              </h2>
              <p className="mt-3 max-w-xl text-slate-300">
                Leads are tracked for follow-up automatically. The engine can
                detect overdue leads, generate a follow-up message, and log the
                send event from inside the dashboard.
              </p>
              <button
                type="button"
                onClick={runFollowUps}
                disabled={isRunningFollowUps}
                className="mt-5 rounded-2xl bg-lime-400 px-5 py-3 font-semibold text-slate-950 transition hover:bg-lime-300 disabled:opacity-70"
              >
                {isRunningFollowUps ? 'Running Follow-ups...' : 'Run Follow-up Engine'}
              </button>
              <div className="mt-4 rounded-2xl border border-white/10 bg-slate-950/70 p-4 text-sm leading-7 text-slate-300">
                {followUpRunResult || 'Run the engine to process all currently due leads.'}
              </div>
            </div>

            <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.04] p-5">
              <p className="text-sm text-slate-400">Due follow-ups</p>
              <div className="mt-4 space-y-3">
                {dueFollowUps.length ? (
                  dueFollowUps.map((lead) => (
                    <article
                      key={lead.id}
                      className="rounded-3xl border border-white/10 bg-slate-950/70 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-lg font-semibold text-white">
                            {lead.name}
                          </h3>
                          <p className="mt-1 text-sm text-slate-400">
                            {lead.source || 'Unknown source'} · {lead.stage}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => markLeadResponded(lead.id)}
                          className="rounded-full border border-white/10 px-3 py-1 text-xs text-slate-300"
                        >
                          Mark Responded
                        </button>
                      </div>
                      <div className="mt-3 text-sm leading-7 text-slate-300">
                        <p>Phone: {lead.phone || 'No phone'}</p>
                        <p>Email: {lead.email || 'No email'}</p>
                        <p>
                          Last follow-up:{' '}
                          {lead.lastFollowUpSentAt
                            ? new Date(lead.lastFollowUpSentAt).toLocaleString()
                            : 'Not sent yet'}
                        </p>
                      </div>
                    </article>
                  ))
                ) : (
                  <EmptyState label="No leads are currently due for follow-up" />
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-[2rem] border border-white/10 bg-slate-950/55 p-6">
          <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <div className="inline-flex rounded-full border border-blue-300/25 bg-blue-400/10 px-4 py-2 text-xs uppercase tracking-[0.3em] text-blue-200">
                Task 13 Google Ads Integration
              </div>
              <h2 className="mt-4 text-3xl font-semibold text-white">
                Sync Google Ads campaigns into the dashboard
              </h2>
              <p className="mt-3 max-w-xl text-slate-300">
                Import campaign performance from Google Ads into the existing
                campaign tracker. If live credentials are missing, a sandbox sync
                keeps the workflow testable in development.
              </p>
              <button
                type="button"
                onClick={syncGoogleAds}
                disabled={isSyncingGoogleAds}
                className="mt-5 rounded-2xl bg-blue-400 px-5 py-3 font-semibold text-slate-950 transition hover:bg-blue-300 disabled:opacity-70"
              >
                {isSyncingGoogleAds ? 'Syncing Google Ads...' : 'Sync Google Ads'}
              </button>
              <div className="mt-4 rounded-2xl border border-white/10 bg-slate-950/70 p-4 text-sm leading-7 text-slate-300">
                {googleAdsResult || 'Run sync to import Google Ads campaigns into Campaign System.'}
              </div>
            </div>

            <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.04] p-5">
              <p className="text-sm text-slate-400">Integration status</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <MetricCard
                  label="Configured"
                  value={googleAdsStatus?.configured ? 'Ready' : 'Sandbox'}
                />
                <MetricCard
                  label="Customer ID"
                  value={googleAdsStatus?.customerId || 'SANDBOX'}
                />
                <MetricCard
                  label="Connection"
                  value={googleAdsStatus?.connection?.status || 'DISCONNECTED'}
                />
                <MetricCard
                  label="Last Sync"
                  value={
                    googleAdsStatus?.connection?.lastSyncedAt
                      ? new Date(googleAdsStatus.connection.lastSyncedAt).toLocaleString()
                      : 'Not yet'
                  }
                />
              </div>
              <div className="mt-4 rounded-2xl border border-white/10 bg-slate-950/70 p-4 text-sm leading-7 text-slate-300">
                <p>Status endpoint: <span className="text-white">GET /api/google-ads/status</span></p>
                <p>Sync endpoint: <span className="text-white">POST /api/google-ads/sync</span></p>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-[2rem] border border-white/10 bg-slate-950/55 p-6">
          <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <div className="inline-flex rounded-full border border-indigo-300/25 bg-indigo-400/10 px-4 py-2 text-xs uppercase tracking-[0.3em] text-indigo-200">
                Task 14 Meta Ads Integration
              </div>
              <h2 className="mt-4 text-3xl font-semibold text-white">
                Sync Facebook and Instagram ad campaigns into the dashboard
              </h2>
              <p className="mt-3 max-w-xl text-slate-300">
                Import Meta Ads performance into the campaign tracker. When live
                credentials are missing, sandbox campaigns keep the integration
                testable during development.
              </p>
              <button
                type="button"
                onClick={syncMetaAds}
                disabled={isSyncingMetaAds}
                className="mt-5 rounded-2xl bg-indigo-400 px-5 py-3 font-semibold text-slate-950 transition hover:bg-indigo-300 disabled:opacity-70"
              >
                {isSyncingMetaAds ? 'Syncing Meta Ads...' : 'Sync Meta Ads'}
              </button>
              <div className="mt-4 rounded-2xl border border-white/10 bg-slate-950/70 p-4 text-sm leading-7 text-slate-300">
                {metaAdsResult || 'Run sync to import Meta Ads campaigns into Campaign System.'}
              </div>
            </div>

            <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.04] p-5">
              <p className="text-sm text-slate-400">Integration status</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <MetricCard
                  label="Configured"
                  value={metaAdsStatus?.configured ? 'Ready' : 'Sandbox'}
                />
                <MetricCard
                  label="Account ID"
                  value={metaAdsStatus?.accountId || 'act_SANDBOX'}
                />
                <MetricCard
                  label="Connection"
                  value={metaAdsStatus?.connection?.status || 'DISCONNECTED'}
                />
                <MetricCard
                  label="Last Sync"
                  value={
                    metaAdsStatus?.connection?.lastSyncedAt
                      ? new Date(metaAdsStatus.connection.lastSyncedAt).toLocaleString()
                      : 'Not yet'
                  }
                />
              </div>
              <div className="mt-4 rounded-2xl border border-white/10 bg-slate-950/70 p-4 text-sm leading-7 text-slate-300">
                <p>Status endpoint: <span className="text-white">GET /api/meta-ads/status</span></p>
                <p>Sync endpoint: <span className="text-white">POST /api/meta-ads/sync</span></p>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-[2rem] border border-white/10 bg-slate-950/55 p-6">
          <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <div className="inline-flex rounded-full border border-rose-300/25 bg-rose-400/10 px-4 py-2 text-xs uppercase tracking-[0.3em] text-rose-200">
                Task 15 TikTok Ads Integration
              </div>
              <h2 className="mt-4 text-3xl font-semibold text-white">
                Sync TikTok campaign performance into the dashboard
              </h2>
              <p className="mt-3 max-w-xl text-slate-300">
                Bring TikTok Ads data into the campaign tracker. Sandbox mode keeps
                the workflow testable until live advertiser credentials are added.
              </p>
              <button
                type="button"
                onClick={syncTikTokAds}
                disabled={isSyncingTikTokAds}
                className="mt-5 rounded-2xl bg-rose-400 px-5 py-3 font-semibold text-slate-950 transition hover:bg-rose-300 disabled:opacity-70"
              >
                {isSyncingTikTokAds ? 'Syncing TikTok Ads...' : 'Sync TikTok Ads'}
              </button>
              <div className="mt-4 rounded-2xl border border-white/10 bg-slate-950/70 p-4 text-sm leading-7 text-slate-300">
                {tikTokAdsResult || 'Run sync to import TikTok Ads campaigns into Campaign System.'}
              </div>
            </div>

            <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.04] p-5">
              <p className="text-sm text-slate-400">Integration status</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <MetricCard
                  label="Configured"
                  value={tikTokAdsStatus?.configured ? 'Ready' : 'Sandbox'}
                />
                <MetricCard
                  label="Advertiser ID"
                  value={tikTokAdsStatus?.advertiserId || 'SANDBOX'}
                />
                <MetricCard
                  label="Connection"
                  value={tikTokAdsStatus?.connection?.status || 'DISCONNECTED'}
                />
                <MetricCard
                  label="Last Sync"
                  value={
                    tikTokAdsStatus?.connection?.lastSyncedAt
                      ? new Date(tikTokAdsStatus.connection.lastSyncedAt).toLocaleString()
                      : 'Not yet'
                  }
                />
              </div>
              <div className="mt-4 rounded-2xl border border-white/10 bg-slate-950/70 p-4 text-sm leading-7 text-slate-300">
                <p>Status endpoint: <span className="text-white">GET /api/tiktok-ads/status</span></p>
                <p>Sync endpoint: <span className="text-white">POST /api/tiktok-ads/sync</span></p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}

function FrontendPreviewApp() {
  const previewCampaigns = [
    { name: 'Ramadan Lead Sprint', spend: '$1,200', revenue: '$4,200', roi: '250%' },
    { name: 'Meta Retargeting Loop', spend: '$760', revenue: '$2,180', roi: '187%' },
    { name: 'TikTok UGC Push', spend: '$980', revenue: '$3,050', roi: '211%' },
  ]

  const previewFeatures = [
    'CRM pipeline and lead tracking',
    'Campaign analytics and KPI dashboard',
    'AI assistant, analyzer, and ads generator',
    'Workspaces, branding, billing, and marketplace',
    'Funnels, automations, WhatsApp, and voice flows',
    'Google, Meta, and TikTok integrations',
  ]

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto max-w-7xl px-6 py-8 sm:px-8 lg:px-12">
        <div className="rounded-[2rem] border border-amber-300/20 bg-amber-400/10 p-4 text-sm text-amber-100">
          Frontend preview mode is active. This Vercel deployment is showing the interface only,
          without the backend, database, or live integrations.
        </div>

        <section className="mt-6 rounded-[2.5rem] border border-white/10 bg-[linear-gradient(135deg,rgba(15,23,42,0.96),rgba(17,24,39,0.88),rgba(180,83,9,0.18))] p-8 lg:p-12">
          <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
            <div>
              <div className="inline-flex rounded-full border border-emerald-300/20 bg-emerald-400/10 px-4 py-2 text-xs uppercase tracking-[0.32em] text-emerald-200">
                SkyClick Agency OS
              </div>
              <h1 className="mt-6 max-w-3xl text-5xl font-semibold leading-tight text-white">
                Fullstack agency operating system, now published as a frontend preview.
              </h1>
              <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-300">
                Use this temporary Vercel deployment to review the product structure, landing
                experience, dashboards, and feature map until the full backend is deployed on a
                real server with PostgreSQL and live credentials.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href="#preview-dashboard"
                  className="rounded-2xl bg-emerald-400 px-5 py-3 font-semibold text-slate-950 transition hover:bg-emerald-300"
                >
                  Explore Preview
                </a>
                <a
                  href="#launch-checklist"
                  className="rounded-2xl border border-white/15 bg-white/5 px-5 py-3 font-semibold text-white transition hover:bg-white/10"
                >
                  Launch Checklist
                </a>
              </div>
            </div>

            <div className="rounded-[2rem] border border-white/10 bg-slate-950/70 p-6">
              <p className="text-sm uppercase tracking-[0.24em] text-slate-400">Preview Snapshot</p>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <MetricCard label="Mode" value="Frontend Only" />
                <MetricCard label="Hosting" value="Vercel" />
                <MetricCard label="Backend" value="Not Connected" />
                <MetricCard label="Database" value="Not Connected" />
                <MetricCard label="CRM Boards" value="6 Stages" />
                <MetricCard label="Integrations" value="7 Modules" />
              </div>
            </div>
          </div>
        </section>

        <section id="preview-dashboard" className="mt-8 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-[2rem] border border-white/10 bg-slate-900/70 p-6">
            <p className="text-sm uppercase tracking-[0.24em] text-slate-400">Preview Dashboard</p>
            <h2 className="mt-4 text-3xl font-semibold text-white">Campaign performance snapshot</h2>
            <div className="mt-6 grid gap-3 md:grid-cols-4">
              <StatCard label="Revenue" value="$9,430" />
              <StatCard label="Spend" value="$2,940" />
              <StatCard label="ROI" value="220%" />
              <StatCard label="Leads" value="146" />
            </div>
            <div className="mt-6 grid gap-4">
              {previewCampaigns.map((campaign) => (
                <div
                  key={campaign.name}
                  className="rounded-[1.5rem] border border-white/10 bg-white/[0.04] p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-lg font-semibold text-white">{campaign.name}</p>
                      <p className="mt-2 text-sm text-slate-400">
                        Preview card only. Live calculations return once the backend is deployed.
                      </p>
                    </div>
                    <div className="grid gap-2 text-right text-sm text-slate-300">
                      <span>Spend: {campaign.spend}</span>
                      <span>Revenue: {campaign.revenue}</span>
                      <span>ROI: {campaign.roi}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[2rem] border border-white/10 bg-slate-900/70 p-6">
            <p className="text-sm uppercase tracking-[0.24em] text-slate-400">Included Modules</p>
            <div className="mt-5 grid gap-3">
              {previewFeatures.map((feature) => (
                <div
                  key={feature}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-slate-200"
                >
                  {feature}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="launch-checklist" className="mt-8 rounded-[2rem] border border-white/10 bg-slate-900/70 p-6">
          <p className="text-sm uppercase tracking-[0.24em] text-slate-400">What Comes Next</p>
          <h2 className="mt-4 text-3xl font-semibold text-white">To make the full product live</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.04] p-5">
              <p className="text-lg font-semibold text-white">Deploy backend and PostgreSQL</p>
              <p className="mt-3 text-sm leading-7 text-slate-300">
                The full system needs Express, Prisma, and PostgreSQL on a real host such as a VPS,
                Railway, Render, or a managed cloud platform.
              </p>
            </div>
            <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.04] p-5">
              <p className="text-lg font-semibold text-white">Add production environment values</p>
              <p className="mt-3 text-sm leading-7 text-slate-300">
                Fill `DATABASE_URL`, `JWT_SECRET`, `PUBLIC_BASE_URL`, and the live credentials for
                OpenAI, Stripe, WhatsApp, Twilio, Meta, TikTok, and Google Ads.
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}

function FormCard({ title, onSubmit, submitLabel, children }) {
  return (
    <form onSubmit={onSubmit} className="rounded-[1.75rem] border border-white/10 bg-white/5 p-5">
      <p className="text-sm uppercase tracking-[0.25em] text-slate-400">{title}</p>
      <div className="mt-4">{children}</div>
      <button type="submit" className="mt-4 w-full rounded-2xl bg-emerald-400 px-4 py-3 font-semibold text-slate-950">
        {submitLabel}
      </button>
    </form>
  )
}

function StatCard({ label, value }) {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/5 p-4">
      <p className="text-sm text-slate-400">{label}</p>
      <p className="mt-2 text-3xl font-semibold text-white">{value}</p>
    </div>
  )
}

function MetricCard({ label, value }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-3">
      <p className="text-xs uppercase tracking-[0.15em] text-slate-500">{label}</p>
      <p className="mt-2 text-lg font-semibold text-white">{value}</p>
    </div>
  )
}

function EmptyState({ label }) {
  return (
    <div className="rounded-2xl border border-dashed border-white/10 px-4 py-6 text-sm text-slate-400">
      {label}
    </div>
  )
}

function Field({ label, value, onChange, placeholder, type = 'text' }) {
  return (
    <label className="flex flex-col gap-2 text-sm text-slate-300">
      <span>{label}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-white outline-none"
      />
    </label>
  )
}

function ColorField({ label, value, onChange }) {
  return (
    <label className="flex flex-col gap-2 text-sm text-slate-300">
      <span>{label}</span>
      <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-950/70 px-3 py-3">
        <input
          type="color"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-10 w-14 cursor-pointer rounded-lg border-0 bg-transparent p-0"
        />
        <input
          type="text"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="w-full bg-transparent text-white outline-none"
        />
      </div>
    </label>
  )
}

export default App
