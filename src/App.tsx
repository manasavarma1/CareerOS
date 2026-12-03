import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { WorkspaceShell } from './components/WorkspaceShell';
import { CareerDiscoveryScreen } from './screens/CareerDiscoveryScreen';
import { CareerRoadmapScreen } from './screens/CareerRoadmapScreen';
import { DashboardScreen } from './screens/DashboardScreen';
import { LandingPage } from './screens/LandingPage';
import { LearningHubScreen } from './screens/LearningHubScreen';
import { MentorScreen } from './screens/MentorScreen';
import { MockInterviewScreen } from './screens/MockInterviewScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { OpportunityHubScreen } from './screens/OpportunityHubScreen';
import { ProfessionalProfileScreen } from './screens/ProfessionalProfileScreen';
import { ProjectStudioScreen } from './screens/ProjectStudioScreen';
import { ReadinessScreen } from './screens/ReadinessScreen';
import { SkillGapScreen } from './screens/SkillGapScreen';
import { careerApi } from './services/api';
import type { OpportunityItem, ScreenId, StudentProfile } from './types/career';

export default function App() {
  const [screen, setScreen] = useState<ScreenId>('landing');
  const [profiles, setProfiles] = useState<StudentProfile[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string>('');
  const [opportunities, setOpportunities] = useState<OpportunityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [bootError, setBootError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function bootstrap() {
      try {
        const [profData, oppData] = await Promise.all([
          careerApi.getProfiles(),
          careerApi.getOpportunities(),
        ]);
        if (cancelled) return;
        const validProfiles = Array.isArray(profData?.profiles)
          ? profData.profiles.filter((p): p is StudentProfile => Boolean(p && p.id))
          : [];
        setProfiles(validProfiles);
        setActiveProfileId(profData?.activeProfileId || validProfiles[0]?.id || '');
        setOpportunities(Array.isArray(oppData?.opportunities) ? oppData.opportunities : []);
      } catch (err) {
        if (!cancelled) {
          setBootError(err instanceof Error ? err.message : 'Unable to load CareerOS data.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    bootstrap();
    return () => {
      cancelled = true;
    };
  }, []);

  const activeProfile =
    profiles.find((p) => p && p.id === activeProfileId) ?? profiles[0] ?? null;

  const handleUpdateProfile = (updated: StudentProfile | undefined | null) => {
    if (!updated || !updated.id) return;
    setProfiles((prev) => {
      const safePrev = Array.isArray(prev)
        ? prev.filter((p): p is StudentProfile => Boolean(p && p.id))
        : [];
      const exists = safePrev.some((p) => p.id === updated.id);
      return exists ? safePrev.map((p) => (p.id === updated.id ? updated : p)) : [updated, ...safePrev];
    });
    setActiveProfileId(updated.id);
  };

  const handleSwitchProfile = async (id: string) => {
    if (!id) return;
    setActiveProfileId(id);
    try {
      const res = await careerApi.activateProfile(id);
      if (res?.profile?.id) {
        handleUpdateProfile(res.profile);
      }
    } catch {
      // ignore transient error; state already switched locally
    }
  };

  const handleResetDemo = async () => {
    try {
      const fresh = await careerApi.resetDemo();
      const validProfiles = Array.isArray(fresh?.profiles)
        ? fresh.profiles.filter((p): p is StudentProfile => Boolean(p && p.id))
        : [];
      if (validProfiles.length > 0) {
        setProfiles(validProfiles);
        setActiveProfileId(fresh.activeProfileId || validProfiles[0].id);
        setScreen('dashboard');
      }
    } catch {
      // ignore
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080D1A] text-slate-200 flex items-center justify-center gap-3">
        <Loader2 className="w-5 h-5 animate-spin text-indigo-400" />
        <span className="text-sm font-medium">Loading CareerOS...</span>
      </div>
    );
  }

  if (bootError || !activeProfile) {
    return (
      <div className="min-h-screen bg-[#080D1A] text-slate-200 flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-xl bg-[#0F1629] border border-rose-500/40 p-6 text-center space-y-4">
          <h1 className="font-display text-xl font-bold text-slate-50">
            Could Not Initialize CareerOS
          </h1>
          <p className="text-sm text-rose-200">{bootError || 'No student profile loaded.'}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-medium"
          >
            Reload Application
          </button>
        </div>
      </div>
    );
  }

  if (screen === 'landing') {
    return (
      <LandingPage
        onStartOnboarding={() => setScreen('onboarding')}
        onEnterWorkspace={(target = 'dashboard') => setScreen(target)}
      />
    );
  }

  if (screen === 'onboarding') {
    return (
      <OnboardingScreen
        onComplete={(newProfile) => {
          handleUpdateProfile(newProfile);
          setScreen('dashboard');
        }}
        onCancel={() => setScreen('dashboard')}
      />
    );
  }

  return (
    <WorkspaceShell
      activeScreen={screen}
      onNavigate={setScreen}
      profile={activeProfile}
      profiles={profiles}
      onSwitchProfile={handleSwitchProfile}
      onResetDemo={handleResetDemo}
    >
      {screen === 'dashboard' && (
        <DashboardScreen
          profile={activeProfile}
          opportunities={opportunities}
          onNavigate={setScreen}
        />
      )}
      {screen === 'discovery' && (
        <CareerDiscoveryScreen
          profile={activeProfile}
          onUpdateProfile={handleUpdateProfile}
          onNavigate={setScreen}
        />
      )}
      {screen === 'roadmap' && (
        <CareerRoadmapScreen
          profile={activeProfile}
          onUpdateProfile={handleUpdateProfile}
          onNavigate={setScreen}
        />
      )}
      {screen === 'skill-gap' && (
        <SkillGapScreen
          profile={activeProfile}
          onUpdateProfile={handleUpdateProfile}
          onNavigate={setScreen}
        />
      )}
      {screen === 'learning' && (
        <LearningHubScreen
          profile={activeProfile}
          onUpdateProfile={handleUpdateProfile}
        />
      )}
      {screen === 'projects' && (
        <ProjectStudioScreen
          profile={activeProfile}
          onUpdateProfile={handleUpdateProfile}
        />
      )}
      {screen === 'opportunities' && (
        <OpportunityHubScreen
          profile={activeProfile}
          opportunities={opportunities}
          onUpdateProfile={handleUpdateProfile}
        />
      )}
      {screen === 'profile' && (
        <ProfessionalProfileScreen
          profile={activeProfile}
          onUpdateProfile={handleUpdateProfile}
        />
      )}
      {screen === 'mentor' && (
        <MentorScreen
          profile={activeProfile}
          onUpdateProfile={handleUpdateProfile}
        />
      )}
      {screen === 'interview' && (
        <MockInterviewScreen
          profile={activeProfile}
          onUpdateProfile={handleUpdateProfile}
        />
      )}
      {screen === 'readiness' && (
        <ReadinessScreen profile={activeProfile} onNavigate={setScreen} />
      )}
    </WorkspaceShell>
  );
}
