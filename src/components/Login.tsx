import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  Mail, Lock, UserIcon, Eye, EyeOff, Globe, LogIn, ShieldPlus, ArrowLeft, AlertCircle,
} from 'lucide-react';
import { supabase } from '../supabase';
import { Language, UserRole, User } from '../types';
import { TRANSLATIONS } from '../constants';
import { DatabaseService } from '../services/DatabaseService';
import { sessionService } from '../utils/sessionService';
import { BrandMark } from './BrandMark';
import {
  Button, Field, Notice, easeEnter, springSoft, staggerContainer, staggerItem,
} from './ui';

interface LoginProps {
  lang: Language;
  // now emit full user object once authenticated
  onLogin: (user: User) => void;
}

interface AdminCount {
  count: number;
}

interface AgencyBranding {
  logo: string;
  navbarLogo: string;
  name: string;
}

export const Login: React.FC<LoginProps> = ({ lang, onLogin }) => {
  const t = TRANSLATIONS[lang];
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [isSigningUp, setIsSigningUp] = useState(false);
  const [adminExists, setAdminExists] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [agencyBranding, setAgencyBranding] = useState<AgencyBranding>({
    logo: '',
    navbarLogo: '',
    name: 'AutoLocation'
  });

  useEffect(() => {
    const checkAdmin = async () => {
      // if we stored a flag locally, skip the network request
      if (localStorage.getItem('signupDone')) {
        setAdminExists(true);
      }
      
      try {
        const { data, error } = await supabase
          .from('admin_count')
          .select('count')
          .single();
        if (data && (data as any).count > 0) {
          setAdminExists(true);
        }
      } catch (err) {
        console.warn('Error checking admin:', err);
      }
    };
    
    const loadAgencyBranding = async () => {
      try {
        const settings = await DatabaseService.getWebsiteSettings();
        if (settings) {
          setAgencyBranding({
            logo: settings.logo || '',
            navbarLogo: settings.navbar_logo || '',
            name: settings.name || 'AutoLocation'
          });
        }
      } catch (err) {
        console.warn('Error loading agency branding:', err);
      }
    };
    
    checkAdmin();
    loadAgencyBranding();
  }, []);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const timestamp = new Date().toLocaleTimeString();
    console.log(`\n[Login] ======= LOGIN/SIGNUP ATTEMPT STARTED at ${timestamp} =======`);
    
    // Prevent double submissions
    if (isSubmitting) {
      console.log('[Login] Form already submitting, ignoring duplicate submission');
      return;
    }
    
    setErrorMessage('');
    setIsSubmitting(true);

    try {
      // SIGNUP FLOW - Always use Supabase Auth
      if (isSigningUp) {
        console.log('[Login] === SIGNUP MODE ===');
        console.log('[Login] Attempting Supabase signup...');
        // Validate the admin fields (name + username + email + password)
        if (!name.trim() || !username.trim() || !email.trim() || !password) {
          setErrorMessage(lang === 'fr'
            ? 'Veuillez remplir le nom, le nom d\'utilisateur, l\'email et le mot de passe.'
            : 'يرجى إدخال الاسم واسم المستخدم والبريد الإلكتروني وكلمة المرور.');
          setIsSubmitting(false);
          return;
        }

        // create new admin user and profile — store name/username/role in auth
        // user_metadata so the account in the Supabase Authentication interface
        // stays aligned with this admin (email + password + profile info).
        const { data: signData, error: signError } = await supabase.auth.signUp(
          {
            email,
            password,
            options: {
              data: {
                full_name: name,
                username,
                role: 'admin',
              },
            },
          }
        );
        if (signError) {
          console.log('[Login] Signup error:', signError.message);
          setErrorMessage(signError.message);
          setIsSubmitting(false);
          return;
        }

        // insert into profiles table for role tracking
        if (signData?.user) {
          const { error: profileError } = await supabase
            .from('profiles')
            .insert({ id: signData.user.id, full_name: name, username, email, role: 'admin' });
          if (profileError) {
            console.error('Profile insert error:', profileError);
          }
        }

        // mark signup done so form disappears permanently
        localStorage.setItem('signupDone', 'true');
        setAdminExists(true);

        // automatically sign in the user
        const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword(
          { email, password }
        );
        if (loginError) {
          console.log('[Login] Auto-signin after signup error:', loginError.message);
          setErrorMessage(loginError.message);
          setIsSubmitting(false);
          return;
        }
        if (loginData.session) {
          const u = loginData.user;
          const role = (u.user_metadata?.role as UserRole) || 'admin';
          const displayName = (u.user_metadata?.full_name as string) || (u.user_metadata?.username as string) || name || u.email || '';

          console.log('[Login] === SIGNUP SUCCESSFUL ===');
          console.log('[Login] Signup user:', { name: displayName, email: u.email, role });
          console.log('[Login] Session token length:', loginData.session.access_token.length);
          console.log('[Login] localStorage after signup:', {
            has_token: !!localStorage.getItem('supabase.auth.token'),
            has_signup_done: !!localStorage.getItem('signupDone')
          });
          
          // Save session
          await sessionService.createSession(
            loginData.session.access_token,
            loginData.session.refresh_token,
            loginData.session.expires_at || Math.floor(Date.now() / 1000) + 3600,
            u.id,
            u.email || '',
            role,
            displayName
          );

          // CRITICAL: Clear all SDK session data to prevent auto-refresh
          console.log('[Login] Clearing SDK session data to prevent auto-refresh...');
          localStorage.removeItem('supabase.auth.token');
          sessionStorage.clear();

          // Clear form
          setEmail('');
          setPassword('');
          setUsername('');
          setName('');
          setIsSigningUp(false);

          console.log('[Login] Calling onLogin callback...');
          onLogin({ name: displayName, email: u.email || '', role, avatar: '' });
        }
        setIsSubmitting(false);
        return;
      }

      // LOGIN FLOW - Determine auth method based on input format
      const credential = email.trim();
      const isEmailInput = credential.includes('@');

      if (!credential || !password) {
        console.log('[Login] Missing credentials - email:', !!credential, 'password:', !!password);
        setErrorMessage(lang === 'fr' 
          ? 'Veuillez entrer vos identifiants.' 
          : 'الرجاء إدخال بيانات الدخول.');
        setIsSubmitting(false);
        return;
      }

      // LOGIN FLOW - All users (admin and workers) use Supabase Auth with email
      // Users must provide email and password to login
      console.log('[Login] === AUTHENTICATION ATTEMPT ===');
      console.log('[Login] Credentials provided - email format:', isEmailInput);
      
      try {
        // For email input: try Supabase Auth first, then fall back to worker RPC
        if (isEmailInput) {
          console.log('[Login] Email authentication for:', credential);
          
          // Try Supabase Auth first (for admin accounts)
          const result = await supabase.auth.signInWithPassword({
            email: credential,
            password
          });
          
          if (result.error) {
            console.log('[Login] Supabase Auth failed:', result.error.message);
            // If Supabase Auth fails, try worker RPC login
            console.log('[Login] Trying worker login via RPC...');
            
            const { data: loginResult, error: rpcError } = await supabase.rpc('login_worker', {
              p_email_or_username: credential,
              p_password: password
            });

            if (rpcError || !loginResult?.success) {
              console.log('[Login] Worker login also failed:', rpcError?.message || loginResult?.error);
              setErrorMessage(lang === 'fr' 
                ? 'Email ou mot de passe incorrect.' 
                : 'البريد الإلكتروني أو كلمة المرور غير صحيحة.');
              setIsSubmitting(false);
              return;
            }

            // Worker RPC login successful
            const worker = loginResult.worker;
            const workerRole = (worker.type as UserRole) || 'worker';
            
            console.log('[Login] === WORKER LOGIN SUCCESSFUL ===');
            console.log('[Login] Worker authenticated:', { name: worker.full_name, email: worker.email, role: workerRole });
            
            // Save worker session to database
            const sessionResult = await sessionService.createSession(
              `worker_token_${Date.now()}`,
              undefined,
              Math.floor(Date.now() / 1000) + (24 * 60 * 60),
              worker.id || `worker_${Date.now()}`,
              worker.email || '',
              workerRole,
              worker.full_name
            );
            
            console.log('[Login] Session saved:', !!sessionResult);
            
            // Clear form
            setEmail('');
            setPassword('');
            setUsername('');
            
            console.log('[Login] Calling onLogin callback...');
            onLogin({
              name: worker.full_name,
              email: worker.email || '',
              role: workerRole,
              avatar: worker.profile_photo || ''
            });
            return;
          }

          if (result.data?.session) {
            const u = result.data.user;
            const role = (u.user_metadata?.role as UserRole) || 'admin';
            const name = (u.user_metadata?.username as string) || u.user_metadata?.full_name || u.email || '';
            
            console.log('[Login] === ADMIN LOGIN SUCCESSFUL ===');
            console.log('[Login] Admin authenticated:', { name, email: u.email, role });
            
            // Save session to database using new session service
            console.log('[Login] Saving session to database...');
            await sessionService.createSession(
              result.data.session.access_token,
              result.data.session.refresh_token,
              result.data.session.expires_at || Math.floor(Date.now() / 1000) + 3600,
              u.id,
              u.email || '',
              role,
              name
            );
            
            // CRITICAL: Clear all SDK session data to prevent auto-refresh
            console.log('[Login] Clearing SDK session data to prevent auto-refresh...');
            localStorage.removeItem('supabase.auth.token');
            sessionStorage.clear();
            
            // Clear form
            setEmail('');
            setPassword('');
            setUsername('');
            
            console.log('[Login] Calling onLogin callback...');
            onLogin({ name, email: u.email || '', role, avatar: '' });
            return;
          }
        } else {
          // For non-email input (username): show error message
          console.log('[Login] Username-based login no longer supported. Please use email.');
          setErrorMessage(lang === 'fr' 
            ? 'Veuillez utiliser votre email pour vous connecter.' 
            : 'يرجى استخدام بريدك الإلكتروني للدخول.');
          setIsSubmitting(false);
          return;
        }
      } catch (error) {
        console.log('[Login] Authentication exception:', error);
        setErrorMessage(lang === 'fr' 
          ? 'Une erreur est survenue lors de la connexion.' 
          : 'حدث خطأ أثناء تسجيل الدخول.');
        setIsSubmitting(false);
        return;
      }
    } catch (error) {
      console.log('[Login] === UNEXPECTED ERROR ===');
      console.log('[Login] Error:', error);
      setErrorMessage(lang === 'fr' 
        ? 'Une erreur est survenue lors de la connexion.' 
        : 'حدث خطأ أثناء تسجيل الدخول.');
      setIsSubmitting(false);
    }
  };

  /** Champ à icône : l'icône est décorative, le padding est logique (ps-*),
      donc l'arabe ne la fait pas chevaucher le texte comme avant. */
  const iconField = (
    Icon: typeof Mail,
    props: React.InputHTMLAttributes<HTMLInputElement>,
    trailing?: React.ReactNode,
  ) => (
    <span className="ds-input-wrap">
      <Icon size={17} className="ds-input-icon" />
      <input
        {...props}
        className={`ds-input ds-input-lead ${trailing ? 'ds-input-trail' : ''}`}
      />
      {trailing}
    </span>
  );

  return (
    <div className="ds-auth">
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="ds-auth-card"
      >
        {/* ── Marque ──────────────────────────────────────────────────── */}
        <motion.div variants={staggerItem} className="text-center">
          {(agencyBranding.navbarLogo || agencyBranding.logo) && (
            <motion.div
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1, ...springSoft }}
              className="flex justify-center mb-4"
            >
              <BrandMark
                logo={agencyBranding.navbarLogo}
                fallbackLogo={agencyBranding.logo}
                name={agencyBranding.name}
                size={76}
                className="drop-shadow-lg"
              />
            </motion.div>
          )}
          <h1 className="ds-auth-title">
            {agencyBranding.name.split(' ').slice(0, 3).join(' ')}
          </h1>
          {/* Le sous-titre ne clignote plus en boucle : une interface qui
              respire en permanence finit par être le seul mouvement qu'on
              voit, et on ne regarde plus le formulaire. */}
          <p className="ds-auth-sub">{isSigningUp ? t.signup : t.login}</p>
        </motion.div>

        {/* ── Formulaire ──────────────────────────────────────────────── */}
        <motion.form variants={staggerItem} className="mt-7 space-y-4" onSubmit={handleSubmit}>
          <AnimatePresence initial={false} mode="popLayout">
            {isSigningUp && (
              <motion.div
                key="signup-fields"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.28, ease: easeEnter }}
                className="space-y-4 overflow-hidden"
              >
                <Field label={lang === 'fr' ? 'Nom complet' : 'الاسم الكامل'}>
                  {iconField(UserIcon, {
                    type: 'text',
                    value: name,
                    onChange: (e) => setName(e.target.value),
                    placeholder: 'Jean Dupont',
                    autoComplete: 'name',
                  })}
                </Field>

                <Field label={t.username}>
                  {iconField(UserIcon, {
                    type: 'text',
                    value: username,
                    onChange: (e) => setUsername(e.target.value),
                    placeholder: 'admin',
                    autoComplete: 'username',
                  })}
                </Field>
              </motion.div>
            )}
          </AnimatePresence>

          <Field
            label={
              isSigningUp
                ? t.email
                : lang === 'fr'
                ? "Email ou nom d'utilisateur"
                : 'البريد الإلكتروني أو اسم المستخدم'
            }
          >
            {iconField(Mail, {
              type: 'text',
              value: email,
              onChange: (e) => setEmail(e.target.value),
              placeholder: isSigningUp ? 'admin@autofutur.com' : 'john.doe ou john@email.com',
              autoComplete: isSigningUp ? 'email' : 'username',
            })}
          </Field>

          <Field label={t.password}>
            {iconField(
              Lock,
              {
                type: showPassword ? 'text' : 'password',
                value: password,
                onChange: (e) => setPassword(e.target.value),
                placeholder: '••••••••',
                autoComplete: isSigningUp ? 'new-password' : 'current-password',
              },
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="ds-input-action"
                aria-label={
                  showPassword
                    ? lang === 'fr' ? 'Masquer le mot de passe' : 'إخفاء كلمة المرور'
                    : lang === 'fr' ? 'Afficher le mot de passe' : 'إظهار كلمة المرور'
                }
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>,
            )}
          </Field>

          <AnimatePresence mode="popLayout">
            {errorMessage && (
              <Notice key={errorMessage} tone="error" icon={AlertCircle}>
                {errorMessage}
              </Notice>
            )}
          </AnimatePresence>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            block
            icon={isSigningUp ? ShieldPlus : LogIn}
            loading={isSubmitting}
          >
            {isSigningUp ? t.signup : t.login}
          </Button>
        </motion.form>

        {/* ── Actions secondaires ─────────────────────────────────────── */}
        <motion.div variants={staggerItem} className="mt-6 space-y-3">
          <p className="ds-auth-sep">{lang === 'fr' ? 'ou' : 'أو'}</p>

          <Button variant="outline" block icon={Globe} onClick={() => navigate('/website')}>
            {lang === 'fr' ? 'Voir le site web' : 'مشاهدة الموقع الإلكتروني'}
          </Button>

          {/* Création du compte admin — disparaît dès qu'un admin existe. */}
          {!adminExists && !isSigningUp && (
            <div className="space-y-1.5 text-center">
              <Button
                variant="secondary"
                block
                icon={ShieldPlus}
                onClick={() => {
                  setErrorMessage('');
                  setIsSigningUp(true);
                }}
              >
                {lang === 'fr' ? 'Créer un compte administrateur' : 'إنشاء حساب مدير'}
              </Button>
              <p className="ds-field-hint">
                {lang === 'fr' ? '(première connexion uniquement)' : '(لأول اتصال فقط)'}
              </p>
            </div>
          )}

          {isSigningUp && (
            <Button
              variant="ghost"
              block
              icon={ArrowLeft}
              onClick={() => {
                setErrorMessage('');
                setIsSigningUp(false);
              }}
            >
              {lang === 'fr' ? 'Retour à la connexion' : 'العودة إلى تسجيل الدخول'}
            </Button>
          )}
        </motion.div>
      </motion.div>
    </div>
  );
};
