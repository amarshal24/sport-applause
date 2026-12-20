import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { SPORTS } from "@/constants/sports";
import { z } from "zod";
import { safeNextPath } from '@/lib/appAccess';
import { Phone, Mail, Eye, EyeOff, UserPlus } from "lucide-react";
import PasswordStrengthIndicator from "@/components/PasswordStrengthIndicator";
import LightningLoader from "@/components/LightningLoader";
import {
  stashInviteCode,
  peekPendingInviteCode,
  lookupPendingInvite,
  redeemPendingInviteIfAny,
} from "@/lib/appInvites";
import { newPasswordProblem } from "@/lib/passwordReset";
import { MIN_MEMBER_AGE, birthDateProblem, rememberUnderAge, tooYoungMessage, underAgeBlocked } from "@/lib/ageCheck";

const authSchema = z.object({
  email: z.string().trim().email({ message: "Invalid email address" }).max(255),
  password: z.string().min(1, { message: "Enter your password" }).max(128),
  username: z.string().trim().min(3, { message: "Username must be at least 3 characters" }).max(50).optional(),
  sports: z.array(z.string()).min(1, { message: "Select at least one sport" }).optional(),
});

const Auth = () => {
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">(() => searchParams.get("mode") === "signup" ? "signup" : "signin");
  const [authMethod, setAuthMethod] = useState<"email" | "phone">("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [selectedSports, setSelectedSports] = useState<string[]>([]);
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [birthDate, setBirthDate] = useState("");
  const [ageBlocked, setAgeBlocked] = useState(underAgeBlocked);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [inviteBanner, setInviteBanner] = useState<string | null>(null);
  const { signUp, signIn, signInWithGoogle, signInWithApple, signInWithPhone, verifyPhoneOtp, resetPassword, user, loading } = useAuth();
  const navigate = useNavigate();
  const storedNext = (() => { try { return sessionStorage.getItem('auth_next'); } catch { return null; } })();
  const rawNext = searchParams.get("next") ?? storedNext ?? "";
  const nextPath = safeNextPath(rawNext);

  useEffect(() => {
    setMode(searchParams.get("mode") === "signup" || searchParams.get("invite") ? "signup" : "signin");
  }, [searchParams]);

  useEffect(() => {
    // Legacy client-only biometric credentials are no longer used for auth.
    localStorage.removeItem('biometric_credential_id');
    localStorage.removeItem('biometric_email');
  }, []);

  // Capture ?invite= from the friend invite link and prefer signup.
  useEffect(() => {
    const inviteFromUrl = searchParams.get("invite");
    if (inviteFromUrl) {
      stashInviteCode(inviteFromUrl);
      setMode("signup");
    }

    const code = inviteFromUrl?.trim().toUpperCase() || peekPendingInviteCode();
    if (!code) return;

    setInviteBanner(`Invite code ${code} — create an account or sign in to connect with your friend.`);

    lookupPendingInvite(code).then((invite) => {
      if (!invite) {
        setInviteBanner("This invite is invalid or already used.");
        return;
      }
      if (invite.invitee_email) {
        setEmail((prev) => prev || invite.invitee_email || "");
      }
      setInviteBanner(`You've been invited! Sign up or sign in to become friends and play together.`);
    });
  }, [searchParams]);

  useEffect(() => {
    // Load remembered email on mount
    const rememberedEmail = localStorage.getItem('remembered_email');
    if (rememberedEmail) {
      setEmail((prev) => prev || rememberedEmail);
      setRememberMe(true);
    }
  }, []);

  useEffect(() => {
    if (loading) return;
    if (!user) return;

    (async () => {
      await redeemPendingInviteIfAny(user.id);
      try { sessionStorage.removeItem('auth_next'); } catch { /* storage unavailable */ }
      navigate(nextPath);
    })();
  }, [user, loading, navigate, nextPath]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setIsSubmitting(true);

    try {
      if (mode === "forgot") {
        const emailResult = z.string().trim().email().safeParse(email);
        if (!emailResult.success) {
          setErrors({ email: "Please enter a valid email address" });
          setIsSubmitting(false);
          return;
        }
        await resetPassword(email);
        setMode("signin");
        setIsSubmitting(false);
        return;
      }

      const data = mode === "signup"
        ? { email, password, username, sports: selectedSports }
        : { email, password };

      const result = authSchema.safeParse(data);
      
      if (!result.success) {
        const fieldErrors: Record<string, string> = {};
        result.error.errors.forEach((err) => {
          if (err.path[0]) {
            fieldErrors[err.path[0].toString()] = err.message;
          }
        });
        setErrors(fieldErrors);
        setIsSubmitting(false);
        return;
      }

      if (mode === "signup") {
        const ageProblem = ageBlocked ? tooYoungMessage : birthDateProblem(birthDate);
        if (ageProblem) {
          if (ageProblem === tooYoungMessage) { rememberUnderAge(); setAgeBlocked(true); }
          setErrors({ birthDate: ageProblem });
          setIsSubmitting(false);
          return;
        }
        const passwordProblem = newPasswordProblem(result.data.password);
        if (passwordProblem) {
          setErrors({ password: passwordProblem });
          setIsSubmitting(false);
          return;
        }
        if (!acceptedTerms) {
          setErrors({ terms: "You must accept the Terms of Service and Privacy Policy" });
          setIsSubmitting(false);
          return;
        }
        const { error } = await signUp(result.data.email, result.data.password, username.trim(), selectedSports, nextPath, birthDate);
        if (error) setErrors({ submit: error.message });
      } else {
        // Handle remember me
        if (rememberMe) {
          localStorage.setItem('remembered_email', email);
        } else {
          localStorage.removeItem('remembered_email');
        }
        const { error } = await signIn(result.data.email, result.data.password);
        if (error) setErrors({ submit: error.message });
      }
    } catch (error) {
      console.error("Auth error:", error);
      setErrors({ submit: "Unable to connect. Please try again." });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setIsSubmitting(true);

    try {
      if (!otpSent) {
        const phoneRegex = /^\+?[1-9]\d{9,14}$/;
        if (!phoneRegex.test(phone.replace(/\s/g, ''))) {
          setErrors({ phone: "Please enter a valid phone number with country code (e.g., +1234567890)" });
          setIsSubmitting(false);
          return;
        }
        
        const { error } = await signInWithPhone(phone);
        if (!error) {
          setOtpSent(true);
        }
      } else {
        if (otp.length !== 6) {
          setErrors({ otp: "Please enter the 6-digit code" });
          setIsSubmitting(false);
          return;
        }
        
        await verifyPhoneOtp(phone, otp);
      }
    } catch (error) {
      console.error("Phone auth error:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getTitle = () => {
    if (authMethod === "phone" && mode === "signin") {
      return otpSent ? "Enter Verification Code" : "Phone Sign In";
    }
    switch (mode) {
      case "signup": return "Create Account";
      case "forgot": return "Reset Password";
      default: return "Welcome Back";
    }
  };

  const getDescription = () => {
    if (authMethod === "phone" && mode === "signin") {
      return otpSent 
        ? `We sent a code to ${phone}` 
        : "Enter your phone number to receive a verification code";
    }
    switch (mode) {
      case "signup": return "Sign up to share your sports moments";
      case "forgot": return "Enter your email and we'll send you a reset link";
      default: return "Sign in to continue to USportz";
    }
  };

  const switchToEmailTab = () => {
    setAuthMethod("email");
    setOtpSent(false);
    setOtp("");
  };

  const switchToPhoneTab = () => {
    setAuthMethod("phone");
    setOtpSent(false);
    setOtp("");
  };

  if (isSubmitting) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <LightningLoader size="lg" text={mode === "signup" ? "Creating your account..." : "Signing you in..."} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 relative overflow-hidden">
      {/* Lightning bolt background effects */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-32 h-32 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-48 h-48 bg-primary/10 rounded-full blur-3xl" />
      </div>
      
      <Card className="w-full max-w-md relative z-10">
        <CardHeader>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-2xl">⚡️</span>
            <span className="text-xl font-bold">U⚡️Sportz</span>
          </div>
          <CardTitle>{getTitle()}</CardTitle>
          <CardDescription>{getDescription()}</CardDescription>
        </CardHeader>
        <CardContent>
          {inviteBanner && (
            <div className="mb-4 flex items-start gap-2 rounded-lg border border-primary/30 bg-primary/10 p-3 text-sm text-foreground">
              <UserPlus className="h-4 w-4 mt-0.5 shrink-0 text-primary" />
              <p>{inviteBanner}</p>
            </div>
          )}

          {mode === "signin" && (
            <Tabs value={authMethod} className="mb-4">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="email" onClick={switchToEmailTab} className="flex items-center gap-2">
                  <Mail className="h-4 w-4" />
                  Email
                </TabsTrigger>
                <TabsTrigger value="phone" onClick={switchToPhoneTab} className="flex items-center gap-2">
                  <Phone className="h-4 w-4" />
                  Phone
                </TabsTrigger>
              </TabsList>
            </Tabs>
          )}

          {authMethod === "phone" && mode === "signin" ? (
            <form onSubmit={handlePhoneSubmit} className="space-y-4">
              {!otpSent ? (
                <div>
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 234 567 8900"
                  />
                  {errors.phone && (
                    <p className="text-sm text-destructive mt-1">{errors.phone}</p>
                  )}
                  <p className="text-xs text-muted-foreground mt-1">
                    Include country code (e.g., +1 for US)
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <Label>Verification Code</Label>
                  <div className="flex justify-center">
                    <InputOTP value={otp} onChange={setOtp} maxLength={6}>
                      <InputOTPGroup>
                        <InputOTPSlot index={0} />
                        <InputOTPSlot index={1} />
                        <InputOTPSlot index={2} />
                        <InputOTPSlot index={3} />
                        <InputOTPSlot index={4} />
                        <InputOTPSlot index={5} />
                      </InputOTPGroup>
                    </InputOTP>
                  </div>
                  {errors.otp && (
                    <p className="text-sm text-destructive text-center">{errors.otp}</p>
                  )}
                  <Button
                    type="button"
                    variant="link"
                    className="w-full text-sm"
                    onClick={() => { setOtpSent(false); setOtp(""); }}
                  >
                    Change phone number
                  </Button>
                </div>
              )}

              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? "Processing..." : otpSent ? "Verify Code" : "Send Code"}
              </Button>

              {/* Social Login for Phone Tab */}
              <div className="relative my-4">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-card px-2 text-muted-foreground">Or continue with</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => signInWithGoogle(nextPath)}
                >
                  <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                  </svg>
                  Google
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => signInWithApple(nextPath)}
                >
                  <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
                  </svg>
                  Apple
                </Button>
              </div>

              <Button
                type="button"
                variant="ghost"
                className="w-full"
                onClick={() => setMode("signup")}
              >
                Don't have an account? Sign up
              </Button>
            </form>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "signup" && (
                <div>
                  <Label htmlFor="username">Username</Label>
                  <Input
                    id="username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="athlete123"
                    maxLength={50}
                  />
                  {errors.username && (
                    <p className="text-sm text-destructive mt-1">{errors.username}</p>
                  )}
                </div>
              )}

              {mode === "signup" && (
                <div>
                  <Label htmlFor="birthDate">Date of birth</Label>
                  <Input
                    id="birthDate"
                    type="date"
                    value={birthDate}
                    max={new Date().toISOString().slice(0, 10)}
                    disabled={ageBlocked}
                    onChange={(e) => setBirthDate(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    You must be {MIN_MEMBER_AGE} or older. Your date of birth stays private.
                  </p>
                  {(errors.birthDate || ageBlocked) && (
                    <p role="alert" className="text-sm text-destructive mt-1">{errors.birthDate ?? tooYoungMessage}</p>
                  )}
                </div>
              )}

              {mode === "signup" && (
                <div className="space-y-3">
                  <Label className="text-sm font-medium">
                    What sports do you play? (Select at least one)
                  </Label>
                  <div className="grid grid-cols-2 gap-3 max-h-64 overflow-y-auto p-2 border rounded-md">
                    {SPORTS.map((sport) => {
                      const Icon = sport.icon;
                      return (
                        <div key={sport.id} className="flex items-center space-x-2">
                          <Checkbox
                            id={sport.id}
                            checked={selectedSports.includes(sport.id)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setSelectedSports([...selectedSports, sport.id]);
                              } else {
                                setSelectedSports(selectedSports.filter(s => s !== sport.id));
                              }
                            }}
                          />
                          <Label
                            htmlFor={sport.id}
                            className="flex items-center gap-2 cursor-pointer text-sm"
                          >
                            <Icon className="w-4 h-4" />
                            {sport.name}
                          </Label>
                        </div>
                      );
                    })}
                  </div>
                  {errors.sports && (
                    <p className="text-sm text-destructive mt-1">{errors.sports}</p>
                  )}
                </div>
              )}
              
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  maxLength={255}
                />
                {errors.email && (
                  <p className="text-sm text-destructive mt-1">{errors.email}</p>
                )}
              </div>

              {mode !== "forgot" && (
                <div>
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      maxLength={128}
                      className="pr-10"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                      onClick={() => setShowPassword(!showPassword)}
                      tabIndex={-1}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <Eye className="h-4 w-4 text-muted-foreground" />
                      )}
                    </Button>
                  </div>
                  {errors.password && (
                    <p className="text-sm text-destructive mt-1">{errors.password}</p>
                  )}
                  {mode === "signup" && <PasswordStrengthIndicator password={password} />}
                </div>
              )}

              {mode === "signup" && (
                <div className="space-y-2">
                  <div className="flex items-start space-x-2">
                    <Checkbox
                      id="terms"
                      checked={acceptedTerms}
                      onCheckedChange={(checked) => setAcceptedTerms(checked === true)}
                      className="mt-0.5"
                    />
                    <Label htmlFor="terms" className="text-sm text-muted-foreground cursor-pointer leading-relaxed">
                      I agree to the{" "}
                      <a href="/terms" className="text-primary underline hover:no-underline" target="_blank">
                        Terms of Service
                      </a>{" "}
                      and{" "}
                      <a href="/privacy" className="text-primary underline hover:no-underline" target="_blank">
                        Privacy Policy
                      </a>
                    </Label>
                  </div>
                  {errors.terms && (
                    <p className="text-sm text-destructive">{errors.terms}</p>
                  )}
                </div>
              )}

              {mode === "signin" && (
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="rememberMe"
                      checked={rememberMe}
                      onCheckedChange={(checked) => setRememberMe(checked === true)}
                    />
                    <Label htmlFor="rememberMe" className="text-sm text-muted-foreground cursor-pointer">
                      Remember me
                    </Label>
                  </div>
                  <Button
                    type="button"
                    variant="link"
                    className="px-0 text-sm text-muted-foreground"
                    onClick={() => setMode("forgot")}
                  >
                    Forgot password?
                  </Button>
                </div>
              )}

              {errors.submit && <p role="alert" className="text-sm text-destructive">{errors.submit}</p>}

              <Button 
                type="submit" 
                className="w-full"
                disabled={isSubmitting}
              >
                {isSubmitting 
                  ? "Processing..." 
                  : mode === "signup" 
                    ? "Sign Up" 
                    : mode === "forgot" 
                      ? "Send Reset Link" 
                      : "Sign In"}
              </Button>

              {mode !== "forgot" && (
                <>
                  <div className="relative my-4">
                    <div className="absolute inset-0 flex items-center">
                      <span className="w-full border-t border-border" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-card px-2 text-muted-foreground">Or continue with</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full"
                      onClick={() => signInWithGoogle(nextPath)}
                    >
                      <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                      </svg>
                      Google
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full"
                      onClick={() => signInWithApple(nextPath)}
                    >
                      <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
                      </svg>
                      Apple
                    </Button>
                  </div>

                </>
              )}

              <div className="flex flex-col gap-2">
                {mode === "forgot" ? (
                  <Button
                    type="button"
                    variant="ghost"
                    className="w-full"
                    onClick={() => setMode("signin")}
                  >
                    Back to Sign In
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="ghost"
                    className="w-full"
                    onClick={() => setMode(mode === "signup" ? "signin" : "signup")}
                  >
                    {mode === "signup" 
                      ? "Already have an account? Sign in" 
                      : "Don't have an account? Sign up"}
                  </Button>
                )}
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Auth;