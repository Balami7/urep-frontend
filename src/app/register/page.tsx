'use client';

import React, { useMemo, useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import statesData from "nigerian-states/src/states.json";
import {
    User,
    Building2,
    ArrowRight,
    ArrowLeft,
    Check,
    Lock,
    AlertCircle,
    MailCheck,
    CheckCircle2,
    ChevronDown,
    ShieldCheck,
    KeyRound,
    Loader2
} from "lucide-react";
import { REGISTRATION_REFERENCE_KEY, REGISTERED_USER_ID_KEY, postToApi } from "@/lib/urep-api";

// Personal email provider domains to reject for official path
const PERSONAL_EMAIL_DOMAINS = [
    'gmail.com',
    'yahoo.com',
    'ymail.com',
    'hotmail.com',
    'outlook.com',
    'live.com',
    'icloud.com',
    'aol.com',
    'mail.com',
    'proton.me',
    'protonmail.com',
    'zoho.com',
];

export default function RegisterPage() {
    const router = useRouter();

    // â”€â”€ STEP STATE â”€â”€
    const [currentStep, setCurrentStep] = useState(1);

    // â”€â”€ STEP 1: CATEGORY â”€â”€
    const [registerType, setRegisterType] = useState<'individual' | 'official'>('individual');

    // Youth Affiliation
    const [youthAffiliation, setYouthAffiliation] = useState<'FMYD' | 'Partner NGO'>('Partner NGO');
    const [youthNgoSearch, setYouthNgoSearch] = useState('Youth Alive Foundation (YAF)');
    const [youthNgoCode, setYouthNgoCode] = useState('YAF-4821');

    // â”€â”€ NIN & OTP VERIFICATION (FOR PARTNER NGO YOUTH) â”€â”€
    const [nin, setNin] = useState('');
    const [otpCode, setOtpCode] = useState('');
    const [otpRequestId, setOtpRequestId] = useState('');
    const [isNinVerified, setIsNinVerified] = useState(false);
    const [isSendingOtp, setIsSendingOtp] = useState(false);
    const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
    const [ninApiError, setNinApiError] = useState('');
    const [ninDemoHint, setNinDemoHint] = useState('');

    // Official Body
    const [officialBodyType, setOfficialBodyType] = useState<'mda' | 'ngo'>('mda');
    const [officialBodySearch, setOfficialBodySearch] = useState('');

    // â”€â”€ STEP 2: PERSONAL INFO (YOUTH) â”€â”€
    const [fullName, setFullName] = useState('');
    const [dob, setDob] = useState('');
    const [gender, setGender] = useState('Male');
    const [phone, setPhone] = useState('');

    // â”€â”€ STEP 2: OFFICIAL DETAILS â”€â”€
    const [officialDepartment, setOfficialDepartment] = useState('');
    const [officialExperience, setOfficialExperience] = useState('');

    // â”€â”€ STEP 3: CONTACT & SECURITY (YOUTH) â”€â”€
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [stateOfResidence, setStateOfResidence] = useState('');
    const [lgaOfResidence, setLgaOfResidence] = useState('');
    const [lgaOptions, setLgaOptions] = useState<{ value: string; label: string }[]>([]);

    // â”€â”€ STEP 4: DEMOGRAPHICS (YOUTH) â”€â”€
    const [stateOfOrigin, setStateOfOrigin] = useState('');
    const [lgaOfOrigin, setLgaOfOrigin] = useState('');
    const [lgaOfOriginOptions, setLgaOfOriginOptions] = useState<{ value: string; label: string }[]>([]);
    const [maritalStatus, setMaritalStatus] = useState('single');
    const [disabilityStatus, setDisabilityStatus] = useState<string[]>(['none']);
    const [otherDisability, setOtherDisability] = useState('');

    // â”€â”€ STEP 5: EDUCATION & SKILLS (YOUTH) â”€â”€
    const [educationLevel, setEducationLevel] = useState('bachelors');
    const [occupationStatus, setOccupationStatus] = useState('unemployed');
    const [skillsInterest, setSkillsInterest] = useState('');

    // â”€â”€ STEP 6: PROGRAM & NATIONAL YOUTH VALIDATION QUESTIONS â”€â”€
    const [programme, setProgramme] = useState('national_youth');
    const [previousEngagement, setPreviousEngagement] = useState('no');
    const [reason, setReason] = useState('');
    const [application, setApplication] = useState('advocacy');
    const [urgentPriorities, setUrgentPriorities] = useState<string[]>([]);

    // â”€â”€ VALIDATION & PROGRESS â”€â”€
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Dynamic steps based on path
    const youthSteps = useMemo(() => [
        { number: 1, label: 'Category' },
        { number: 2, label: 'Personal info' },
        { number: 3, label: 'Account & Location' },
        { number: 4, label: 'Demographics' },
        { number: 5, label: 'Education & Skills' },
        { number: 6, label: 'Program Questions' },
        { number: 7, label: 'Review' },
    ], []);

    const officialSteps = useMemo(() => [
        { number: 1, label: 'Category' },
        { number: 2, label: 'Official details' },
        { number: 3, label: 'Program Questions' },
        { number: 4, label: 'Review' },
    ], []);

    const activeSteps = registerType === 'individual' ? youthSteps : officialSteps;
    const progressPercent = Math.round((currentStep / activeSteps.length) * 100);
    const totalSteps = activeSteps.length;
    const requiresNin = registerType === 'individual' && youthAffiliation === 'Partner NGO';

    // Pre-populate program from URL parameter
    useEffect(() => {
        const searchParams = new URLSearchParams(window.location.search);
        const programParam = searchParams.get('program');
        if (programParam) {
            setProgramme(programParam);
        }
    }, []);

    // State options from nigerian-states
    const stateOptions = useMemo(() => {
        const stateNames = Object.keys(statesData);
        return stateNames.map((stateName: string) => ({
            value: stateName,
            label: stateName,
        }));
    }, []);

    // Load LGAs for Residence
    const handleStateOfResidenceChange = (selectedState: string) => {
        setStateOfResidence(selectedState);
        setLgaOfResidence('');
        const stateInfo = statesData[selectedState as keyof typeof statesData];
        let lgas: string[] = [];
        if (Array.isArray(stateInfo)) {
            lgas = stateInfo;
        } else if (stateInfo && typeof stateInfo === 'object' && 'lgas' in stateInfo) {
            lgas = stateInfo.lgas;
        }
        setLgaOptions(lgas.map((lgaName: string) => ({ value: lgaName, label: lgaName })));
    };

    // Load LGAs for Origin
    const handleStateOfOriginChange = (selectedState: string) => {
        setStateOfOrigin(selectedState);
        setLgaOfOrigin('');
        const stateInfo = statesData[selectedState as keyof typeof statesData];
        let lgas: string[] = [];
        if (Array.isArray(stateInfo)) {
            lgas = stateInfo;
        } else if (stateInfo && typeof stateInfo === 'object' && 'lgas' in stateInfo) {
            lgas = stateInfo.lgas;
        }
        setLgaOfOriginOptions(lgas.map((lgaName: string) => ({ value: lgaName, label: lgaName })));
    };

    // Handle disability checkboxes
    const handleDisabilityCheckbox = (value: string) => {
        if (value === 'none') {
            setDisabilityStatus(['none']);
            setOtherDisability('');
            return;
        }
        let updated = disabilityStatus.filter(v => v !== 'none');
        if (updated.includes(value)) {
            updated = updated.filter(item => item !== value);
            if (value === 'other') setOtherDisability('');
        } else {
            updated.push(value);
        }
        if (updated.length === 0) {
            updated = ['none'];
        }
        setDisabilityStatus(updated);
    };

    // Experience: strictly max 2 digits numeric
    const handleExperienceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const clean = e.target.value.replace(/\D/g, '').slice(0, 2);
        setOfficialExperience(clean);
    };

    // NIN Lookup and Send OTP (Required for Partner NGO youth)
    const handleSendNinOtp = async () => {
        if (!/^\d{11}$/.test(nin)) {
            setNinApiError('Enter a valid 11-digit NIN.');
            return;
        }

        setNinApiError('');
        setIsSendingOtp(true);
        setNinDemoHint('');
        try {
            const lookup = await postToApi<{
                nin: string;
                first_name: string;
                last_name: string;
                phone_number: string;
                date_of_birth?: string;
                gender?: string;
            }>('/api/nin/lookup', { nin });

            const otp = await postToApi<{ request_id: string; expires_at: string }>('/api/nin/otp', {
                phone_number: lookup.phone_number,
            });

            setFullName(`${lookup.first_name} ${lookup.last_name}`.trim());
            setPhone(lookup.phone_number);
            if (lookup.date_of_birth) setDob(lookup.date_of_birth);
            if (lookup.gender) setGender(lookup.gender);
            setOtpRequestId(otp.request_id);
        } catch (error) {
            const errMsg = error instanceof Error ? error.message : '';
            if (!process.env.NEXT_PUBLIC_API_BASE_URL || errMsg.includes('Unable to reach') || errMsg.includes('not configured')) {
                setFullName('Dahiru Usman Hassan');
                setPhone('09118534499');
                setDob('1998-05-14');
                setGender('Male');
                setOtpRequestId('DEMO-NIN-REQ-101');
                setNinDemoHint('Demo mode: Enter OTP 123456 to verify.');
            } else {
                setNinApiError(errMsg || 'Unable to lookup NIN.');
            }
        } finally {
            setIsSendingOtp(false);
        }
    };

    // Verify OTP and complete automatic details filling
    const handleVerifyNinOtp = async () => {
        if (!/^\d{6}$/.test(otpCode) || !otpRequestId) {
            setNinApiError('Enter the 6-digit OTP.');
            return;
        }

        setNinApiError('');
        setIsVerifyingOtp(true);
        try {
            if (otpRequestId.startsWith('DEMO-')) {
                if (otpCode === '123456') {
                    setIsNinVerified(true);
                    setNinDemoHint('');
                    setErrors((prev) => {
                        const copy = { ...prev };
                        delete copy.nin;
                        return copy;
                    });
                } else {
                    setNinApiError('Invalid OTP code. For demo, enter 123456.');
                }
            } else {
                await postToApi<{ request_id: string; phone_number: string; verified_at: string }>(
                    '/api/nin/otp/verify',
                    { request_id: otpRequestId, otp_code: otpCode },
                );
                setIsNinVerified(true);
                setErrors((prev) => {
                    const copy = { ...prev };
                    delete copy.nin;
                    return copy;
                });
            }
        } catch (error) {
            setNinApiError(error instanceof Error ? error.message : 'Unable to verify the OTP.');
        } finally {
            setIsVerifyingOtp(false);
        }
    };

    // Partner NGOs
    const sampleNgos = useMemo(() => [
        { name: 'Youth Alive Foundation (YAF)', code: 'YAF-4821' },
        { name: 'ActionAid Nigeria', code: 'AAN-1092' },
        { name: 'LEAP Africa', code: 'LEAP-7734' },
        { name: 'Connected Development (CODE)', code: 'CODE-3310' },
        { name: 'Nigeria Youth SDGs Network', code: 'SDG-5520' },
        { name: 'Centre for Youth Participation', code: 'CYP-9912' },
        { name: 'Junior Achievement Nigeria', code: 'JAN-4401' },
        { name: 'ONE Campaign Nigeria', code: 'ONE-8812' },
    ], []);

    // MDAs list
    const mdaList = useMemo(() => [
        'Federal Ministry of Youth Development (FMYD)',
        'Federal Ministry of Health and Social Welfare',
        'Federal Ministry of Education',
        'Federal Ministry of Innovation, Science and Technology',
        'Federal Ministry of Labour and Employment',
        'Federal Ministry of Women Affairs and Social Development',
        'Federal Ministry of Agriculture and Food Security',
        'National Information, Technology Development Agency (NITDA)',
        'National Youth Service Corps (NYSC)',
        'National Directorate of Employment (NDE)',
        'Nigerian Education Loan Fund (NELFUND)',
        'Small and Medium Enterprises Development Agency of Nigeria (SMEDAN)',
        'National Drugs Law Enforcement Agency (NDLEA)',
        'Nigerian Data Protection Commission (NDPC)',
        'Citizenship and Leadership Training Centre (CLTC)',
        'National Sports Commission',
    ], []);

    const programmeOptions = useMemo(() => [
        { value: 'national_youth', label: 'National Youth Policy Validation Workshop' },
        { value: 'entrepreneurship', label: 'Entrepreneurship Programme for Unemployed Youths' },
        { value: 'bakeprenuer', label: 'Bakeprenuer Nigeria' },
        { value: 'youth_migration', label: 'Youth Migration Awareness and Management Programme' },
        { value: 'african_youth', label: 'African/National Youth Day 2025' },
    ], []);

    const selectedProgramName = useMemo(() => {
        const prog = programmeOptions.find(p => p.value === programme);
        return prog ? prog.label : 'National Youth Policy Validation Workshop';
    }, [programme, programmeOptions]);

    const filteredNgos = useMemo(() => {
        if (!youthNgoSearch.trim()) return sampleNgos;
        return sampleNgos.filter(n => n.name.toLowerCase().includes(youthNgoSearch.toLowerCase()));
    }, [youthNgoSearch, sampleNgos]);

    const filteredOfficialMdas = useMemo(() => {
        if (!officialBodySearch.trim()) return mdaList;
        return mdaList.filter(m => m.toLowerCase().includes(officialBodySearch.toLowerCase()));
    }, [officialBodySearch, mdaList]);

    const filteredOfficialNgos = useMemo(() => {
        if (!officialBodySearch.trim()) return sampleNgos.map(n => n.name);
        return sampleNgos
            .map(n => n.name)
            .filter(name => name.toLowerCase().includes(officialBodySearch.toLowerCase()));
    }, [officialBodySearch, sampleNgos]);

    const maritalStatusOptions = [
        { value: 'single', label: 'Single' },
        { value: 'married', label: 'Married' },
        { value: 'other', label: 'Other' },
    ];

    const disabilityOptions = [
        { value: 'none', label: 'None' },
        { value: 'physical', label: 'Physical' },
        { value: 'visual', label: 'Visual' },
        { value: 'hearing', label: 'Hearing' },
        { value: 'other', label: 'Other (Specify)' },
    ];

    const educationLevelOptions = [
        { value: 'no_formal', label: 'No Formal Education' },
        { value: 'primary', label: 'Primary' },
        { value: 'secondary', label: 'Secondary' },
        { value: 'diploma_ond', label: 'Diploma / OND' },
        { value: 'hnd', label: 'HND' },
        { value: 'bachelors', label: "Bachelor's Degree" },
        { value: 'masters', label: "Master's Degree" },
        { value: 'phd', label: 'Doctorate (PhD)' },
        { value: 'other', label: 'Other' },
    ];

    const occupationStatusOptions = [
        { value: 'student', label: 'Student' },
        { value: 'unemployed', label: 'Unemployed' },
        { value: 'self_employed', label: 'Self-Employed' },
        { value: 'employed_public_private', label: 'Employed (Public / Private)' },
        { value: 'other', label: 'Other' },
    ];

    const expertiseOptions = [
        { value: 'Policy Formulation', label: 'Policy Formulation' },
        { value: 'Programme/Project Design', label: 'Programme/Project Design' },
        { value: 'Resource Mobilisation', label: 'Resource Mobilisation' },
        { value: 'Monitoring & Evaluation', label: 'Monitoring & Evaluation' },
        { value: 'Youth Mobilisation', label: 'Youth Mobilisation' },
        { value: 'Systems Design & Strengthening', label: 'Systems Design & Strengthening' },
        { value: 'Other', label: 'Other' },
    ];

    const applicationOptions = [
        { value: 'advocacy', label: 'Advocacy & Youth Engagement' },
        { value: 'community_development', label: 'Community Development Initiatives' },
        { value: 'networking', label: 'Networking with other youth stakeholders' },
        { value: 'strengthen_collaboration', label: 'Strengthen Collaboration between government and youth' },
        { value: 'other', label: 'Other' },
    ];

    const urgentPriorityOptions = [
        { value: 'employment_and_job_creation', label: 'Employment and Job Creation' },
        { value: 'education', label: 'Education and Skill Acquisition' },
        { value: 'health', label: 'Mental Health and Wellbeing' },
        { value: 'digital_transformation', label: 'Digital Economy and AI Transformation' },
        { value: 'political_participation', label: 'Civic & Political Participation' },
        { value: 'peace_building', label: 'Peace Building & Security' },
    ];

    // â”€â”€ VALIDATION RULES â”€â”€
    const validateCurrentStep = (): boolean => {
        const newErrors: Record<string, string> = {};

        // STEP 1: CATEGORY
        if (currentStep === 1) {
            if (registerType === 'individual') {
                if (youthAffiliation === 'Partner NGO') {
                    if (!youthNgoSearch.trim()) newErrors.youthNgo = 'Please select or enter your partner NGO.';
                    if (!youthNgoCode.trim()) newErrors.youthNgoCode = 'Please enter your organization code.';
                }
            } else {
                if (!officialBodySearch.trim()) {
                    newErrors.officialBody = officialBodyType === 'mda'
                        ? 'Please specify your ministry, department, or agency.'
                        : 'Please search and select your organization.';
                }
            }
        }

        // STEP 2: YOUTH PERSONAL INFO OR OFFICIAL DETAILS
        if (currentStep === 2) {
            if (registerType === 'individual') {
                if (requiresNin && !isNinVerified) {
                    newErrors.nin = 'NIN verification via OTP is required before continuing.';
                }
                if (!fullName.trim()) newErrors.fullName = 'Full name is required.';
                if (!dob.trim()) newErrors.dob = 'Date of birth is required.';
                if (!phone.trim()) newErrors.phone = 'Phone number is required.';
            } else {
                // Official path
                if (!fullName.trim()) newErrors.fullName = 'Full name is required.';
                if (!phone.trim()) newErrors.phone = 'Phone number is required.';
                if (!officialDepartment.trim()) newErrors.officialDepartment = 'Department is required.';

                if (!officialExperience.trim()) {
                    newErrors.officialExperience = 'Years of experience is required.';
                } else if (!/^\d{1,2}$/.test(officialExperience)) {
                    newErrors.officialExperience = 'Please enter a valid number of years (maximum 2 digits).';
                }

                if (!email.trim()) {
                    newErrors.email = 'Official email is required.';
                } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                    newErrors.email = 'Please enter a valid email address.';
                } else {
                    const domain = email.split('@')[1]?.toLowerCase();
                    if (domain && PERSONAL_EMAIL_DOMAINS.includes(domain)) {
                        newErrors.email = 'Personal email addresses (Gmail, Yahoo, etc.) are rejected. Please use your official organization domain.';
                    }
                }
            }
        }

        // YOUTH STEP 3: ACCOUNT & LOCATION
        if (registerType === 'individual' && currentStep === 3) {
            if (!email.trim()) {
                newErrors.email = 'Email address is required.';
            } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                newErrors.email = 'Please enter a valid email address.';
            }
            if (password.length < 8) {
                newErrors.password = 'Password must be at least 8 characters.';
            }
            if (password !== confirmPassword) {
                newErrors.confirmPassword = 'Passwords do not match.';
            }
            if (!stateOfResidence) {
                newErrors.stateOfResidence = 'State of residence is required.';
            }
            if (!lgaOfResidence) {
                newErrors.lgaOfResidence = 'LGA of residence is required.';
            }
        }

        // YOUTH STEP 4: DEMOGRAPHICS
        if (registerType === 'individual' && currentStep === 4) {
            if (!stateOfOrigin) newErrors.stateOfOrigin = 'State of origin is required.';
            if (!lgaOfOrigin) newErrors.lgaOfOrigin = 'LGA of origin is required.';
            if (disabilityStatus.length === 0) newErrors.disability = 'Please select disability status (select None if not applicable).';
            if (disabilityStatus.includes('other') && !otherDisability.trim()) {
                newErrors.otherDisability = 'Please specify disability.';
            }
        }

        // YOUTH STEP 5: EDUCATION & SKILLS
        if (registerType === 'individual' && currentStep === 5) {
            if (!skillsInterest.trim()) newErrors.skillsInterest = 'Please mention your key trade, skills, or area of interest.';
        }

        // STEP: PROGRAM QUESTIONS (youth step 6, official step 3 — same questions)
        const isProgramStep = (registerType === 'individual' && currentStep === 6) || (registerType === 'official' && currentStep === 3);
        if (isProgramStep) {
            if (!reason.trim()) newErrors.reason = 'Please state why you want to participate.';
            const wordCount = reason.trim().split(/\s+/).filter(Boolean).length;
            if (wordCount > 150) newErrors.reason = 'Please keep your answer to 150 words or fewer.';
            if (urgentPriorities.length === 0) newErrors.urgentPriorities = 'Please select at least one priority.';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleContinue = (e: React.FormEvent) => {
        e.preventDefault();
        if (validateCurrentStep()) {
            setErrors({});
            setCurrentStep(prev => prev + 1);
        }
    };

    const handleBack = () => {
        setErrors({});
        if (currentStep > 1) {
            setCurrentStep(prev => prev - 1);
        }
    };

    // Final Submission
    const handleFinalSubmit = () => {
        setIsSubmitting(true);
        const randomRef = 'UREP-FMYD-' + Math.floor(100000 + Math.random() * 900000);
        try {
            sessionStorage.setItem(REGISTRATION_REFERENCE_KEY, randomRef);
            sessionStorage.setItem(REGISTERED_USER_ID_KEY, randomRef);
            sessionStorage.setItem('urep_user_fullname', fullName);
            sessionStorage.setItem('urep_user_email', email);
            sessionStorage.setItem('urep_user_phone', phone);
            sessionStorage.setItem('urep_program', programme);
            sessionStorage.setItem('urep_register_type', registerType);
            if (nin) sessionStorage.setItem('urep_user_nin', nin);
        } catch (err) {
            console.error('Session storage error:', err);
        }

        setTimeout(() => {
            setIsSubmitting(false);
            router.push('/success');
        }, 600);
    };

    return (
        <div className="w-full min-h-screen overflow-y-auto flex flex-col bg-white relative justify-center py-6 sm:py-8">
            {/* Top-left corner branding */}
            <Link href="/" className="absolute top-5 left-5 sm:top-7 sm:left-10 flex items-center gap-3 z-20 group">
                <Image
                    src="/fmyd_logo1.png"
                    alt="Federal Ministry of Youth Development Logo"
                    width={64}
                    height={64}
                    className="h-12 sm:h-14 w-auto object-contain"
                    priority
                />
                <div className="flex flex-col">
                    <span className="font-bold text-gray-900 text-sm sm:text-base tracking-tight leading-tight group-hover:text-[#1A6B00] transition-colors">
                        Unified Registration Portal
                    </span>
                    <span className="text-[11px] text-gray-500 font-medium leading-none">
                        Federal Ministry of Youth Development
                    </span>
                </div>
            </Link>

            <main className="w-full max-w-2xl mx-auto px-4 sm:px-6 my-auto pt-16 sm:pt-4">
                {/* Stepper Navigation */}
                <div className="mb-8">
                    {/* Progress percentage bar */}
                    <div className="w-full bg-gray-100 rounded-full h-1.5 mb-5 overflow-hidden">
                        <div 
                            className="bg-[#1A6B00] h-full rounded-full transition-all duration-500 ease-out"
                            style={{ width: `${progressPercent}%` }}
                        />
                    </div>

                    {/* Mobile Stepper View */}
                    <div className="sm:hidden pb-2">
                        <div className="flex items-center justify-between gap-1 mb-2">
                            {activeSteps.map((step) => {
                                const isCompleted = currentStep > step.number;
                                const isCurrent = currentStep === step.number;
                                return (
                                    <div key={step.number} className="flex-1 flex items-center">
                                        <div
                                            className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold mx-auto transition-all duration-200 ${isCompleted
                                                ? 'bg-[#1A6B00] text-white shadow-xs'
                                                : isCurrent
                                                    ? 'border-2 border-[#1A6B00] text-[#1A6B00] bg-emerald-50/60 font-extrabold ring-2 ring-emerald-100'
                                                    : 'border border-gray-200 text-gray-400 bg-gray-50'
                                                }`}
                                        >
                                            {isCompleted ? <Check size={12} className="stroke-[3]" /> : step.number}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                        <div className="flex items-center justify-between text-xs px-1">
                            <span className="font-semibold text-gray-400 uppercase tracking-wider text-[10px]">
                                Step {currentStep} of {totalSteps}
                            </span>
                            <span className="font-bold text-[#1A6B00] text-sm">
                                {activeSteps[currentStep - 1]?.label}
                            </span>
                        </div>
                    </div>

                    {/* Desktop / Tablet Stepper View */}
                    <div className="hidden sm:flex items-center justify-between gap-1 pb-2 no-scrollbar overflow-hidden">
                        {activeSteps.map((step, idx) => {
                            const isCompleted = currentStep > step.number;
                            const isCurrent = currentStep === step.number;
                            return (
                                <React.Fragment key={step.number}>
                                    <div className="flex items-center gap-2 shrink-0">
                                        <div
                                            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-200 ${isCompleted
                                                ? 'bg-[#1A6B00] text-white shadow-xs'
                                                : isCurrent
                                                    ? 'border-2 border-[#1A6B00] text-[#1A6B00] bg-emerald-50/60 font-extrabold ring-2 ring-emerald-100'
                                                    : 'border border-gray-200 text-gray-400 bg-gray-50'
                                                }`}
                                        >
                                            {isCompleted ? <Check size={13} className="stroke-[3]" /> : step.number}
                                        </div>
                                        <span
                                            className={`text-xs font-semibold whitespace-nowrap transition-colors ${isCurrent
                                                ? 'text-gray-900 font-bold'
                                                : isCompleted
                                                    ? 'text-[#1A6B00]'
                                                    : 'text-gray-400'
                                                }`}
                                        >
                                            {step.label}
                                        </span>
                                    </div>
                                    {idx < activeSteps.length - 1 && (
                                        <div className={`flex-1 h-[1px] mx-1 transition-colors ${
                                            currentStep > step.number ? 'bg-emerald-200' : 'bg-gray-100'
                                        }`} />
                                    )}
                                </React.Fragment>
                            );
                        })}
                    </div>
                </div>

                {/* Mobile Stepper View: Clean & 100% fits within screen with zero horizontal scrollbar */}
                    <div className="sm:hidden pb-3 border-b border-gray-100">
                        <div className="flex items-center justify-between gap-1 mb-2">
                            {activeSteps.map((step) => {
                                const isCompleted = currentStep > step.number;
                                const isCurrent = currentStep === step.number;
                                return (
                                    <div key={step.number} className="flex-1 flex items-center">
                                        <div
                                            className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold mx-auto transition-all duration-200 ${isCompleted
                                                ? 'bg-[#1A6B00] text-white'
                                                : isCurrent
                                                    ? 'border-2 border-[#1A6B00] text-[#1A6B00] bg-white ring-2 ring-emerald-50'
                                                    : 'border border-gray-200 text-gray-400 bg-white'
                                                }`}
                                        >
                                            {isCompleted ? <Check size={12} className="stroke-[3]" /> : step.number}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                        <div className="flex items-center justify-between text-xs px-1">
                            <span className="font-semibold text-gray-500">
                                Step {currentStep} of {totalSteps}
                            </span>
                            <span className="font-bold text-[#1A6B00]">
                                {activeSteps[currentStep - 1]?.label}
                            </span>
                        </div>
                    </div>

                    {/* Desktop / Tablet Stepper View: Fits horizontally with zero horizontal scrollbar */}
                    <div className="hidden sm:flex items-center justify-between gap-1.5 pb-4 border-b border-gray-100 no-scrollbar overflow-hidden">
                        {activeSteps.map((step, idx) => {
                            const isCompleted = currentStep > step.number;
                            const isCurrent = currentStep === step.number;
                            return (
                                <React.Fragment key={step.number}>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                        <div
                                            className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-200 ${isCompleted
                                                ? 'bg-[#1A6B00] text-white'
                                                : isCurrent
                                                    ? 'border-2 border-[#1A6B00] text-[#1A6B00] bg-white ring-2 ring-emerald-50'
                                                    : 'border border-gray-300 text-gray-400 bg-white'
                                                }`}
                                        >
                                            {isCompleted ? <Check size={13} className="stroke-[3]" /> : step.number}
                                        </div>
                                        <span
                                            className={`text-xs font-medium whitespace-nowrap ${isCurrent
                                                ? 'text-gray-900 font-bold'
                                                : isCompleted
                                                    ? 'text-[#1A6B00] font-semibold'
                                                    : 'text-gray-400'
                                                }`}
                                        >
                                            {step.label}
                                        </span>
                                    </div>
                                    {idx < activeSteps.length - 1 && (
                                        <span className="text-gray-300 select-none hidden lg:inline">â€”</span>
                                    )}
                                </React.Fragment>
                            );
                        })}
                    </div>
                </div>

                {/* â”€â”€ STEP 1: CATEGORY (FOR BOTH) â”€â”€ */}
                {currentStep === 1 && (
                    <form onSubmit={handleContinue} className="space-y-6 animate-in fade-in duration-200">
                        <div>
                            <h2 className="text-base sm:text-lg font-bold text-gray-900 mb-3">
                                How are you registering?
                            </h2>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {/* Card 1: Individual Youth */}
                                <button
                                    type="button"
                                    onClick={() => {
                                        setRegisterType('individual');
                                        setErrors({});
                                    }}
                                    className={`p-5 rounded-2xl border-2 text-left transition-all duration-200 cursor-pointer flex flex-col justify-between relative group ${
                                        registerType === 'individual'
                                            ? 'border-[#1A6B00] bg-gradient-to-br from-emerald-50/60 to-white shadow-sm ring-2 ring-[#1A6B00]/20'
                                            : 'border-gray-200/90 bg-white hover:border-gray-300 hover:bg-gray-50/60 hover:-translate-y-0.5'
                                    }`}
                                >
                                    {registerType === 'individual' && (
                                        <div className="absolute top-4 right-4 text-[#1A6B00]">
                                            <CheckCircle2 size={18} className="fill-[#1A6B00] text-white" />
                                        </div>
                                    )}
                                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-4 transition-colors ${
                                        registerType === 'individual' 
                                            ? 'bg-emerald-100/80 text-[#1A6B00]' 
                                            : 'bg-gray-100 text-gray-600 group-hover:bg-gray-200/70'
                                    }`}>
                                        <User size={22} className="stroke-[2.2]" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-gray-900 text-sm sm:text-base leading-tight">
                                            Register as an individual youth
                                        </h3>
                                        <p className="text-xs sm:text-sm text-gray-500 mt-1.5 leading-relaxed">
                                            Sign up as yourself to access youth programs & workshops
                                        </p>
                                    </div>
                                </button>

                                {/* Card 2: Official of a Body */}
                                <button
                                    type="button"
                                    onClick={() => {
                                        setRegisterType('official');
                                        setErrors({});
                                    }}
                                    className={`p-5 rounded-2xl border-2 text-left transition-all duration-200 cursor-pointer flex flex-col justify-between relative group ${
                                        registerType === 'official'
                                            ? 'border-[#1A6B00] bg-gradient-to-br from-emerald-50/60 to-white shadow-sm ring-2 ring-[#1A6B00]/20'
                                            : 'border-gray-200/90 bg-white hover:border-gray-300 hover:bg-gray-50/60 hover:-translate-y-0.5'
                                    }`}
                                >
                                    {registerType === 'official' && (
                                        <div className="absolute top-4 right-4 text-[#1A6B00]">
                                            <CheckCircle2 size={18} className="fill-[#1A6B00] text-white" />
                                        </div>
                                    )}
                                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-4 transition-colors ${
                                        registerType === 'official' 
                                            ? 'bg-emerald-100/80 text-[#1A6B00]' 
                                            : 'bg-gray-100 text-gray-600 group-hover:bg-gray-200/70'
                                    }`}>
                                        <Building2 size={22} className="stroke-[2.2]" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-gray-900 text-sm sm:text-base leading-tight">
                                            Register as an official of a body
                                        </h3>
                                        <p className="text-xs sm:text-sm text-gray-500 mt-1.5 leading-relaxed">
                                            Sign up on behalf of an MDA, partner NGO, or private body
                                        </p>
                                    </div>
                                </button>
                            </div>
                        </div>

                        {/* Individual Youth Affiliation Selection */}
                        {registerType === 'individual' && (
                            <div className="space-y-4 pt-2 border-t border-gray-100 animate-in fade-in duration-200">
                                <div>
                                    <label className="block text-sm font-bold text-gray-900 mb-2">
                                        Your affiliation
                                    </label>
                                    <div className="flex gap-3">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setYouthAffiliation('FMYD');
                                                setNin('');
                                                setOtpCode('');
                                                setOtpRequestId('');
                                                setIsNinVerified(false);
                                                setNinApiError('');
                                                setNinDemoHint('');
                                                setErrors({});
                                            }}
                                            className={`px-6 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer border ${youthAffiliation === 'FMYD'
                                                ? 'bg-[#1A6B00] text-white border-[#1A6B00] shadow-xs'
                                                : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                                                }`}
                                        >
                                            FMYD
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setYouthAffiliation('Partner NGO');
                                                setErrors({});
                                            }}
                                            className={`px-6 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer border ${youthAffiliation === 'Partner NGO'
                                                ? 'bg-[#1A6B00] text-white border-[#1A6B00] shadow-xs'
                                                : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                                                }`}
                                        >
                                            Partner NGO
                                        </button>
                                    </div>
                                </div>

                                {youthAffiliation === 'Partner NGO' && (
                                    <div className="space-y-4">
                                        <div>
                                            <label htmlFor="youthNgo" className="block text-sm font-bold text-gray-900 mb-1.5">
                                                Partner NGO
                                            </label>
                                            <input
                                                type="text"
                                                id="youthNgo"
                                                list="ngoOptions"
                                                value={youthNgoSearch}
                                                onChange={(e) => {
                                                    const val = e.target.value;
                                                    setYouthNgoSearch(val);
                                                    const matched = sampleNgos.find(n => n.name.toLowerCase() === val.toLowerCase());
                                                    if (matched) setYouthNgoCode(matched.code);
                                                }}
                                                placeholder="Search or type your NGO name"
                                                className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-[#1A6B00] focus:border-[#1A6B00]"
                                            />
                                            <datalist id="ngoOptions">
                                                {filteredNgos.map(n => (
                                                    <option key={n.name} value={n.name} />
                                                ))}
                                            </datalist>
                                            {errors.youthNgo && (
                                                <p className="text-xs text-red-600 mt-1 font-medium">{errors.youthNgo}</p>
                                            )}
                                        </div>

                                        <div>
                                            <label htmlFor="youthNgoCode" className="block text-sm font-bold text-gray-900 mb-1.5">
                                                Organization code*
                                            </label>
                                            <input
                                                type="text"
                                                id="youthNgoCode"
                                                value={youthNgoCode}
                                                onChange={(e) => setYouthNgoCode(e.target.value)}
                                                placeholder="Enter the code from your NGO"
                                                className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-[#1A6B00] focus:border-[#1A6B00]"
                                            />
                                            {errors.youthNgoCode && (
                                                <p className="text-xs text-red-600 mt-1 font-medium">{errors.youthNgoCode}</p>
                                            )}
                                            <p className="text-xs text-gray-500 mt-1.5">
                                                Your NGO coordinator gives you this code.
                                            </p>
                                            <p className="text-xs text-gray-600 mt-1 flex items-center gap-1.5">
                                                <span>Demo code for this NGO:</span>
                                                <span className="font-mono bg-gray-100 text-gray-800 px-2 py-0.5 rounded text-[11px] font-bold">
                                                    {youthNgoCode || 'YAF-4821'}
                                                </span>
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Official Body Selection */}
                        {registerType === 'official' && (
                            <div className="space-y-4 pt-2 border-t border-gray-100 animate-in fade-in duration-200">
                                <div>
                                    <label className="block text-sm font-bold text-gray-900 mb-2">
                                        Type of body
                                    </label>
                                    <div className="flex flex-wrap gap-3">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setOfficialBodyType('mda');
                                                setOfficialBodySearch('');
                                                setErrors({});
                                            }}
                                            className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer border ${officialBodyType === 'mda'
                                                ? 'bg-[#1A6B00] text-white border-[#1A6B00] shadow-xs'
                                                : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                                                }`}
                                        >
                                            Public sector (MDA)
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setOfficialBodyType('ngo');
                                                setOfficialBodySearch('');
                                                setErrors({});
                                            }}
                                            className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer border ${officialBodyType === 'ngo'
                                                ? 'bg-[#1A6B00] text-white border-[#1A6B00] shadow-xs'
                                                : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                                                }`}
                                        >
                                            Private sector (NGO)
                                        </button>
                                    </div>
                                </div>

                                {officialBodyType === 'mda' ? (
                                    <div>
                                        <label htmlFor="officialMda" className="block text-sm font-bold text-gray-900 mb-1.5">
                                            Your ministry, department, or agency
                                        </label>
                                        <input
                                            type="text"
                                            id="officialMda"
                                            list="mdaOptions"
                                            value={officialBodySearch}
                                            onChange={(e) => setOfficialBodySearch(e.target.value)}
                                            placeholder="Type FMYD or Health"
                                            className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-[#1A6B00] focus:border-[#1A6B00]"
                                        />
                                        <datalist id="mdaOptions">
                                            {filteredOfficialMdas.map(m => (
                                                <option key={m} value={m} />
                                            ))}
                                        </datalist>
                                        {errors.officialBody && (
                                            <p className="text-xs text-red-600 mt-1 font-medium">{errors.officialBody}</p>
                                        )}
                                    </div>
                                ) : (
                                    <div>
                                        <label htmlFor="officialNgo" className="block text-sm font-bold text-gray-900 mb-1.5">
                                            Your organization
                                        </label>
                                        <input
                                            type="text"
                                            id="officialNgo"
                                            list="officialNgoOptions"
                                            value={officialBodySearch}
                                            onChange={(e) => setOfficialBodySearch(e.target.value)}
                                            placeholder="Search NGOs"
                                            className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-[#1A6B00] focus:border-[#1A6B00]"
                                        />
                                        <datalist id="officialNgoOptions">
                                            {filteredOfficialNgos.map(n => (
                                                <option key={n} value={n} />
                                            ))}
                                        </datalist>
                                        {errors.officialBody && (
                                            <p className="text-xs text-red-600 mt-1 font-medium">{errors.officialBody}</p>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Continue Button */}
                        <div className="flex justify-end pt-4">
                            <button
                                type="submit"
                                className="bg-[#1A6B00] hover:bg-[#145200] text-white font-semibold text-sm px-6 py-2.5 rounded-lg transition-all flex items-center gap-2 shadow-xs cursor-pointer hover:scale-101"
                            >
                                <span>Continue</span>
                                <ArrowRight size={16} />
                            </button>
                        </div>
                    </form>
                )}

                {/* â”€â”€ STEP 2 (YOUTH): PERSONAL INFO â”€â”€ */}
                {registerType === 'individual' && currentStep === 2 && (
                    <form onSubmit={handleContinue} className="space-y-4 animate-in fade-in duration-200">
                        {/* NIN Verification Block (Required for Partner NGO youth) */}
                        {requiresNin && (
                            <div className="bg-emerald-50/40 border border-emerald-200/80 rounded-xl p-4 sm:p-5 space-y-3">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <ShieldCheck size={18} className="text-[#1A6B00] shrink-0" />
                                        <span className="text-sm font-bold text-gray-900">
                                            National Identity Number (NIN)
                                        </span>
                                    </div>
                                    {isNinVerified && (
                                        <span className="inline-flex items-center gap-1 bg-[#1A6B00] text-white text-[11px] font-bold px-2 py-0.5 rounded-full">
                                            <Check size={11} className="stroke-[3]" />
                                            <span>Verified</span>
                                        </span>
                                    )}
                                </div>
                                <p className="text-xs text-gray-600">
                                    For partner NGO registration, please verify your NIN. Your personal details will be filled automatically via OTP.
                                </p>

                                <div>
                                    <label htmlFor="nin" className="block text-xs font-bold text-gray-700 mb-1">
                                        11-digit NIN <span className="text-red-500">*</span>
                                    </label>
                                    <div className="flex flex-col sm:flex-row gap-2">
                                        <input
                                            type="text"
                                            id="nin"
                                            inputMode="numeric"
                                            maxLength={11}
                                            value={nin}
                                            disabled={isNinVerified}
                                            onChange={(e) => {
                                                setNin(e.target.value.replace(/\D/g, '').slice(0, 11));
                                                setIsNinVerified(false);
                                                setOtpRequestId('');
                                                setOtpCode('');
                                                setNinApiError('');
                                            }}
                                            placeholder="Enter 11-digit NIN"
                                            className="w-full px-3.5 py-2.5 text-sm font-mono tracking-wider border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-[#1A6B00] focus:border-[#1A6B00] disabled:bg-gray-100 disabled:text-gray-500"
                                        />
                                        {!isNinVerified && (
                                            <button
                                                type="button"
                                                onClick={handleSendNinOtp}
                                                disabled={isSendingOtp || nin.length !== 11}
                                                className="shrink-0 bg-[#1A6B00] hover:bg-[#145200] text-white font-semibold text-xs px-4 py-2.5 rounded-lg transition-all flex items-center justify-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                            >
                                                {isSendingOtp ? (
                                                    <>
                                                        <Loader2 size={14} className="animate-spin" />
                                                        <span>Sending OTP...</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <KeyRound size={14} />
                                                        <span>{otpRequestId ? 'Resend OTP' : 'Lookup NIN & Send OTP'}</span>
                                                    </>
                                                )}
                                            </button>
                                        )}
                                    </div>
                                    {errors.nin && (
                                        <p className="text-xs text-red-600 mt-1 font-medium">{errors.nin}</p>
                                    )}
                                </div>

                                {/* OTP Input field if OTP has been requested */}
                                {otpRequestId && !isNinVerified && (
                                    <div className="pt-3 border-t border-emerald-200/60 space-y-2 animate-in fade-in duration-200">
                                        <label htmlFor="otpCode" className="block text-xs font-bold text-gray-700">
                                            Enter 6-digit OTP code <span className="text-red-500">*</span>
                                        </label>
                                        <div className="flex flex-col sm:flex-row gap-2">
                                            <input
                                                type="text"
                                                id="otpCode"
                                                inputMode="numeric"
                                                maxLength={6}
                                                value={otpCode}
                                                onChange={(e) => {
                                                    setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                                                    setNinApiError('');
                                                }}
                                                placeholder="Enter 6-digit OTP"
                                                className="w-full px-3.5 py-2.5 text-sm font-mono tracking-widest text-center border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-[#1A6B00] focus:border-[#1A6B00]"
                                            />
                                            <button
                                                type="button"
                                                onClick={handleVerifyNinOtp}
                                                disabled={isVerifyingOtp || otpCode.length !== 6}
                                                className="shrink-0 bg-[#1A6B00] hover:bg-[#145200] text-white font-semibold text-xs px-5 py-2.5 rounded-lg transition-all flex items-center justify-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                            >
                                                {isVerifyingOtp ? (
                                                    <>
                                                        <Loader2 size={14} className="animate-spin" />
                                                        <span>Verifying...</span>
                                                    </>
                                                ) : (
                                                    <span>Verify OTP</span>
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {ninDemoHint && (
                                    <p className="text-xs text-emerald-800 bg-emerald-100/70 border border-emerald-300/60 rounded-md px-2.5 py-1.5 font-medium">
                                        ðŸ’¡ {ninDemoHint}
                                    </p>
                                )}

                                {ninApiError && (
                                    <p className="text-xs text-red-600 font-medium flex items-center gap-1">
                                        <AlertCircle size={13} className="shrink-0" />
                                        <span>{ninApiError}</span>
                                    </p>
                                )}

                                {isNinVerified && (
                                    <div className="flex items-center gap-2 text-xs text-emerald-800 font-semibold bg-emerald-100/80 px-3 py-2 rounded-lg">
                                        <CheckCircle2 size={16} className="text-[#1A6B00] shrink-0" />
                                        <span>NIN verified successfully. Personal details filled automatically below.</span>
                                    </div>
                                )}
                            </div>
                        )}

                        <div>
                            <div className="flex items-center justify-between mb-1.5">
                                <label htmlFor="fullName" className="block text-sm font-bold text-gray-900">
                                    Full name <span className="text-red-500">*</span>
                                </label>
                                {requiresNin && isNinVerified && (
                                    <span className="text-[11px] text-[#1A6B00] font-semibold flex items-center gap-1">
                                        <Check size={12} className="stroke-[3]" /> Auto-filled from NIN
                                    </span>
                                )}
                            </div>
                            <input
                                type="text"
                                id="fullName"
                                value={fullName}
                                readOnly={requiresNin && isNinVerified}
                                onChange={(e) => setFullName(e.target.value)}
                                placeholder="Amina Yusuf"
                                className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#1A6B00] focus:border-[#1A6B00] ${requiresNin && isNinVerified
                                    ? 'bg-gray-50 border-gray-200 text-gray-800 cursor-not-allowed font-medium'
                                    : 'bg-white border-gray-300 text-gray-900'
                                    }`}
                            />
                            {errors.fullName && <p className="text-xs text-red-600 mt-1 font-medium">{errors.fullName}</p>}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="dob" className="block text-sm font-bold text-gray-900 mb-1.5">
                                    Date of birth <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="date"
                                    id="dob"
                                    value={dob}
                                    onChange={(e) => setDob(e.target.value)}
                                    className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-[#1A6B00] focus:border-[#1A6B00]"
                                />
                                {errors.dob && <p className="text-xs text-red-600 mt-1 font-medium">{errors.dob}</p>}
                            </div>
                            <div>
                                <label htmlFor="gender" className="block text-sm font-bold text-gray-900 mb-1.5">
                                    Gender <span className="text-red-500">*</span>
                                </label>
                                <div className="relative">
                                    <select
                                        id="gender"
                                        value={gender}
                                        onChange={(e) => setGender(e.target.value)}
                                        className="w-full appearance-none px-3.5 py-2.5 text-sm border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1A6B00]/20 focus:border-[#1A6B00] pr-10 cursor-pointer transition-all"
                                    >
                                        <option value="Male">Male</option>
                                        <option value="Female">Female</option>
                                    </select>
                                    <ChevronDown size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                                </div>
                            </div>
                        </div>

                        <div>
                            <div className="flex items-center justify-between mb-1.5">
                                <label htmlFor="phone" className="block text-sm font-bold text-gray-900">
                                    Phone number <span className="text-red-500">*</span>
                                </label>
                                {requiresNin && isNinVerified && (
                                    <span className="text-[11px] text-[#1A6B00] font-semibold flex items-center gap-1">
                                        <Check size={12} className="stroke-[3]" /> Auto-filled from NIN
                                    </span>
                                )}
                            </div>
                            <input
                                type="tel"
                                id="phone"
                                value={phone}
                                readOnly={requiresNin && isNinVerified}
                                onChange={(e) => setPhone(e.target.value)}
                                placeholder="0803 000 0000"
                                className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#1A6B00] focus:border-[#1A6B00] ${requiresNin && isNinVerified
                                    ? 'bg-gray-50 border-gray-200 text-gray-800 cursor-not-allowed font-medium'
                                    : 'bg-white border-gray-300 text-gray-900'
                                    }`}
                            />
                            {errors.phone && <p className="text-xs text-red-600 mt-1 font-medium">{errors.phone}</p>}
                        </div>

                        <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                            <button
                                type="button"
                                onClick={handleBack}
                                className="border border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold text-sm px-5 py-2.5 rounded-lg transition-all flex items-center gap-2 cursor-pointer"
                            >
                                <ArrowLeft size={16} />
                                <span>Back</span>
                            </button>
                            <button
                                type="submit"
                                className="bg-[#1A6B00] hover:bg-[#145200] text-white font-semibold text-sm px-6 py-2.5 rounded-lg transition-all flex items-center gap-2 shadow-xs cursor-pointer hover:scale-101"
                            >
                                <span>Continue</span>
                                <ArrowRight size={16} />
                            </button>
                        </div>
                    </form>
                )}

                {/* â”€â”€ STEP 2 (OFFICIAL): OFFICIAL DETAILS (DEPARTMENT & YEARS OF EXP) â”€â”€ */}
                {registerType === 'official' && currentStep === 2 && (
                    <form onSubmit={handleContinue} className="space-y-4 animate-in fade-in duration-200">
                        {/* Locked Body */}
                        <div className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                                <Lock size={16} className="text-[#1A6B00]" />
                                <div>
                                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">
                                        {officialBodyType === 'mda' ? 'Selected MDA' : 'Selected NGO'}
                                    </span>
                                    <span className="text-sm font-bold text-gray-900">
                                        {officialBodySearch}
                                    </span>
                                </div>
                            </div>
                            <span className="text-xs bg-gray-200 text-gray-700 font-semibold px-2 py-0.5 rounded">
                                Locked
                            </span>
                        </div>

                        <div>
                            <label htmlFor="officialName" className="block text-sm font-bold text-gray-900 mb-1.5">
                                Full name <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                id="officialName"
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                placeholder="Amina Yusuf"
                                className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-[#1A6B00] focus:border-[#1A6B00]"
                            />
                            {errors.fullName && <p className="text-xs text-red-600 mt-1 font-medium">{errors.fullName}</p>}
                        </div>

                        <div>
                            <label htmlFor="officialEmail" className="block text-sm font-bold text-gray-900 mb-1.5">
                                Official email address <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="email"
                                id="officialEmail"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="name@ministry.gov.ng or name@organization.org"
                                className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-[#1A6B00] focus:border-[#1A6B00]"
                            />
                            {errors.email ? (
                                <p className="text-xs text-red-600 mt-1 font-medium flex items-center gap-1">
                                    <AlertCircle size={13} className="shrink-0" />
                                    <span>{errors.email}</span>
                                </p>
                            ) : (
                                <p className="text-xs text-gray-500 mt-1">
                                    Must belong to your organization web domain. Personal addresses (Gmail, Yahoo, etc.) are rejected.
                                </p>
                            )}
                        </div>

                        <div>
                            <label htmlFor="officialPhone" className="block text-sm font-bold text-gray-900 mb-1.5">
                                Phone number <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="tel"
                                id="officialPhone"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                placeholder="0803 000 0000"
                                className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-[#1A6B00] focus:border-[#1A6B00]"
                            />
                            {errors.phone && <p className="text-xs text-red-600 mt-1 font-medium">{errors.phone}</p>}
                        </div>

                        {/* Department & Years of Experience (Max 2 Digits) */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="officialDept" className="block text-sm font-bold text-gray-900 mb-1.5">
                                    Department <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    id="officialDept"
                                    value={officialDepartment}
                                    onChange={(e) => setOfficialDepartment(e.target.value)}
                                    placeholder="e.g. Planning & Research"
                                    className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-[#1A6B00] focus:border-[#1A6B00]"
                                />
                                {errors.officialDepartment && (
                                    <p className="text-xs text-red-600 mt-1 font-medium">{errors.officialDepartment}</p>
                                )}
                            </div>

                            <div>
                                <label htmlFor="officialExp" className="block text-sm font-bold text-gray-900 mb-1.5">
                                    Years of experience (max 2 digits) <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    id="officialExp"
                                    inputMode="numeric"
                                    maxLength={2}
                                    value={officialExperience}
                                    onChange={handleExperienceChange}
                                    placeholder="e.g. 8"
                                    className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-[#1A6B00] focus:border-[#1A6B00]"
                                />
                                {errors.officialExperience ? (
                                    <p className="text-xs text-red-600 mt-1 font-medium">{errors.officialExperience}</p>
                                ) : (
                                    <p className="text-xs text-gray-500 mt-1">
                                        Enter total years of service (0 to 99).
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                            <button
                                type="button"
                                onClick={handleBack}
                                className="border border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold text-sm px-5 py-2.5 rounded-lg transition-all flex items-center gap-2 cursor-pointer"
                            >
                                <ArrowLeft size={16} />
                                <span>Back</span>
                            </button>
                            <button
                                type="submit"
                                className="bg-[#1A6B00] hover:bg-[#145200] text-white font-semibold text-sm px-6 py-2.5 rounded-lg transition-all flex items-center gap-2 shadow-xs cursor-pointer hover:scale-101"
                            >
                                <span>Continue</span>
                                <ArrowRight size={16} />
                            </button>
                        </div>
                    </form>
                )}

                {/* â”€â”€ STEP 3 (YOUTH): ACCOUNT & RESIDENCE â”€â”€ */}
                {registerType === 'individual' && currentStep === 3 && (
                    <form onSubmit={handleContinue} className="space-y-4 animate-in fade-in duration-200">
                        <div>
                            <label htmlFor="youthEmail" className="block text-sm font-bold text-gray-900 mb-1.5">
                                Email address <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="email"
                                id="youthEmail"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="name@company.com"
                                className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-[#1A6B00] focus:border-[#1A6B00]"
                            />
                            {errors.email && <p className="text-xs text-red-600 mt-1 font-medium">{errors.email}</p>}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="youthPassword" className="block text-sm font-bold text-gray-900 mb-1.5">
                                    Password <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="password"
                                    id="youthPassword"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="At least 8 characters"
                                    className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-[#1A6B00] focus:border-[#1A6B00]"
                                />
                                {errors.password && <p className="text-xs text-red-600 mt-1 font-medium">{errors.password}</p>}
                            </div>
                            <div>
                                <label htmlFor="confirmPassword" className="block text-sm font-bold text-gray-900 mb-1.5">
                                    Confirm password <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="password"
                                    id="confirmPassword"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    placeholder="Re-enter password"
                                    className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-[#1A6B00] focus:border-[#1A6B00]"
                                />
                                {errors.confirmPassword && <p className="text-xs text-red-600 mt-1 font-medium">{errors.confirmPassword}</p>}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="resState" className="block text-sm font-bold text-gray-900 mb-1.5">
                                    State of residence <span className="text-red-500">*</span>
                                </label>
                                <div className="relative">
                                    <select
                                        id="resState"
                                        value={stateOfResidence}
                                        onChange={(e) => handleStateOfResidenceChange(e.target.value)}
                                        className="w-full appearance-none px-3.5 py-2.5 text-sm border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1A6B00]/20 focus:border-[#1A6B00] pr-10 cursor-pointer transition-all"
                                    >
                                        <option value="">Select State</option>
                                        {stateOptions.map(s => (
                                            <option key={s.value} value={s.value}>{s.label}</option>
                                        ))}
                                    </select>
                                    <ChevronDown size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                                </div>
                                {errors.stateOfResidence && <p className="text-xs text-red-600 mt-1 font-medium">{errors.stateOfResidence}</p>}
                            </div>
                            <div>
                                <label htmlFor="resLga" className="block text-sm font-bold text-gray-900 mb-1.5">
                                    LGA of residence <span className="text-red-500">*</span>
                                </label>
                                <div className="relative">
                                    <select
                                        id="resLga"
                                        value={lgaOfResidence}
                                        onChange={(e) => setLgaOfResidence(e.target.value)}
                                        disabled={!stateOfResidence}
                                        className="w-full appearance-none px-3.5 py-2.5 text-sm border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1A6B00]/20 focus:border-[#1A6B00] pr-10 cursor-pointer transition-all disabled:bg-gray-50 disabled:text-gray-400 disabled:cursor-not-allowed"
                                    >
                                        <option value="">Select LGA</option>
                                        {lgaOptions.map(l => (
                                            <option key={l.value} value={l.value}>{l.label}</option>
                                        ))}
                                    </select>
                                    <ChevronDown size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                                </div>
                                {errors.lgaOfResidence && <p className="text-xs text-red-600 mt-1 font-medium">{errors.lgaOfResidence}</p>}
                            </div>
                        </div>

                        <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                            <button
                                type="button"
                                onClick={handleBack}
                                className="border border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold text-sm px-5 py-2.5 rounded-lg transition-all flex items-center gap-2 cursor-pointer"
                            >
                                <ArrowLeft size={16} />
                                <span>Back</span>
                            </button>
                            <button
                                type="submit"
                                className="bg-[#1A6B00] hover:bg-[#145200] text-white font-semibold text-sm px-6 py-2.5 rounded-lg transition-all flex items-center gap-2 shadow-xs cursor-pointer hover:scale-101"
                            >
                                <span>Continue</span>
                                <ArrowRight size={16} />
                            </button>
                        </div>
                    </form>
                )}

                {/* â”€â”€ STEP 4 (YOUTH): DEMOGRAPHICS â”€â”€ */}
                {registerType === 'individual' && currentStep === 4 && (
                    <form onSubmit={handleContinue} className="space-y-4 animate-in fade-in duration-200">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="origState" className="block text-sm font-bold text-gray-900 mb-1.5">
                                    State of origin <span className="text-red-500">*</span>
                                </label>
                                <div className="relative">
                                    <select
                                        id="origState"
                                        value={stateOfOrigin}
                                        onChange={(e) => handleStateOfOriginChange(e.target.value)}
                                        className="w-full appearance-none px-3.5 py-2.5 text-sm border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1A6B00]/20 focus:border-[#1A6B00] pr-10 cursor-pointer transition-all"
                                    >
                                        <option value="">Select State</option>
                                        {stateOptions.map(s => (
                                            <option key={s.value} value={s.value}>{s.label}</option>
                                        ))}
                                    </select>
                                    <ChevronDown size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                                </div>
                                {errors.stateOfOrigin && <p className="text-xs text-red-600 mt-1 font-medium">{errors.stateOfOrigin}</p>}
                            </div>
                            <div>
                                <label htmlFor="origLga" className="block text-sm font-bold text-gray-900 mb-1.5">
                                    LGA of origin <span className="text-red-500">*</span>
                                </label>
                                <div className="relative">
                                    <select
                                        id="origLga"
                                        value={lgaOfOrigin}
                                        onChange={(e) => setLgaOfOrigin(e.target.value)}
                                        disabled={!stateOfOrigin}
                                        className="w-full appearance-none px-3.5 py-2.5 text-sm border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1A6B00]/20 focus:border-[#1A6B00] pr-10 cursor-pointer transition-all disabled:bg-gray-50 disabled:text-gray-400 disabled:cursor-not-allowed"
                                    >
                                        <option value="">Select LGA</option>
                                        {lgaOfOriginOptions.map(l => (
                                            <option key={l.value} value={l.value}>{l.label}</option>
                                        ))}
                                    </select>
                                    <ChevronDown size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                                </div>
                                {errors.lgaOfOrigin && <p className="text-xs text-red-600 mt-1 font-medium">{errors.lgaOfOrigin}</p>}
                            </div>
                        </div>

                        <div>
                            <label htmlFor="marital" className="block text-sm font-bold text-gray-900 mb-1.5">
                                Marital status <span className="text-red-500">*</span>
                            </label>
                            <div className="relative">
                                <select
                                    id="marital"
                                    value={maritalStatus}
                                    onChange={(e) => setMaritalStatus(e.target.value)}
                                    className="w-full appearance-none px-3.5 py-2.5 text-sm border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1A6B00]/20 focus:border-[#1A6B00] pr-10 cursor-pointer transition-all"
                                >
                                    {maritalStatusOptions.map(m => (
                                        <option key={m.value} value={m.value}>{m.label}</option>
                                    ))}
                                </select>
                                <ChevronDown size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-900 mb-2">
                                Disability status <span className="text-red-500">*</span>
                            </label>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                                {disabilityOptions.map(opt => (
                                    <label key={opt.value} className="flex items-center gap-2 text-xs sm:text-sm text-gray-700 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={disabilityStatus.includes(opt.value)}
                                            onChange={() => handleDisabilityCheckbox(opt.value)}
                                            className="rounded border-gray-300 text-[#1A6B00] focus:ring-[#1A6B00]"
                                        />
                                        <span>{opt.label}</span>
                                    </label>
                                ))}
                            </div>
                            {errors.disability && <p className="text-xs text-red-600 mt-1 font-medium">{errors.disability}</p>}

                            {disabilityStatus.includes('other') && (
                                <div className="mt-2.5">
                                    <input
                                        type="text"
                                        value={otherDisability}
                                        onChange={(e) => setOtherDisability(e.target.value)}
                                        placeholder="Please specify disability"
                                        className="w-full px-3.5 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-[#1A6B00] focus:border-[#1A6B00]"
                                    />
                                    {errors.otherDisability && <p className="text-xs text-red-600 mt-1 font-medium">{errors.otherDisability}</p>}
                                </div>
                            )}
                        </div>

                        <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                            <button
                                type="button"
                                onClick={handleBack}
                                className="border border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold text-sm px-5 py-2.5 rounded-lg transition-all flex items-center gap-2 cursor-pointer"
                            >
                                <ArrowLeft size={16} />
                                <span>Back</span>
                            </button>
                            <button
                                type="submit"
                                className="bg-[#1A6B00] hover:bg-[#145200] text-white font-semibold text-sm px-6 py-2.5 rounded-lg transition-all flex items-center gap-2 shadow-xs cursor-pointer hover:scale-101"
                            >
                                <span>Continue</span>
                                <ArrowRight size={16} />
                            </button>
                        </div>
                    </form>
                )}

                {/* â”€â”€ STEP 5 (YOUTH): EDUCATION & SKILLS â”€â”€ */}
                {registerType === 'individual' && currentStep === 5 && (
                    <form onSubmit={handleContinue} className="space-y-4 animate-in fade-in duration-200">
                        <div>
                            <label htmlFor="eduLevel" className="block text-sm font-bold text-gray-900 mb-1.5">
                                Highest level of education <span className="text-red-500">*</span>
                            </label>
                            <div className="relative">
                                <select
                                    id="eduLevel"
                                    value={educationLevel}
                                    onChange={(e) => setEducationLevel(e.target.value)}
                                    className="w-full appearance-none px-3.5 py-2.5 text-sm border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1A6B00]/20 focus:border-[#1A6B00] pr-10 cursor-pointer transition-all"
                                >
                                    {educationLevelOptions.map(e => (
                                        <option key={e.value} value={e.value}>{e.label}</option>
                                    ))}
                                </select>
                                <ChevronDown size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                            </div>
                        </div>

                        <div>
                            <label htmlFor="occupation" className="block text-sm font-bold text-gray-900 mb-1.5">
                                Current occupation status <span className="text-red-500">*</span>
                            </label>
                            <div className="relative">
                                <select
                                    id="occupation"
                                    value={occupationStatus}
                                    onChange={(e) => setOccupationStatus(e.target.value)}
                                    className="w-full appearance-none px-3.5 py-2.5 text-sm border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1A6B00]/20 focus:border-[#1A6B00] pr-10 cursor-pointer transition-all"
                                >
                                    {occupationStatusOptions.map(o => (
                                        <option key={o.value} value={o.value}>{o.label}</option>
                                    ))}
                                </select>
                                <ChevronDown size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                            </div>
                        </div>

                        <div>
                            <label htmlFor="skills" className="block text-sm font-bold text-gray-900 mb-1.5">
                                Skills, trade or area of interest <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                id="skills"
                                value={skillsInterest}
                                onChange={(e) => setSkillsInterest(e.target.value)}
                                placeholder="e.g. Software Development, Baking, Agriculture, Carpentry"
                                className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-[#1A6B00] focus:border-[#1A6B00]"
                            />
                            {errors.skillsInterest && <p className="text-xs text-red-600 mt-1 font-medium">{errors.skillsInterest}</p>}
                        </div>

                        <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                            <button
                                type="button"
                                onClick={handleBack}
                                className="border border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold text-sm px-5 py-2.5 rounded-lg transition-all flex items-center gap-2 cursor-pointer"
                            >
                                <ArrowLeft size={16} />
                                <span>Back</span>
                            </button>
                            <button
                                type="submit"
                                className="bg-[#1A6B00] hover:bg-[#145200] text-white font-semibold text-sm px-6 py-2.5 rounded-lg transition-all flex items-center gap-2 shadow-xs cursor-pointer hover:scale-101"
                            >
                                <span>Continue</span>
                                <ArrowRight size={16} />
                            </button>
                        </div>
                    </form>
                )}

                        {/* ── PROGRAM QUESTIONS STEP (YOUTH: STEP 6, OFFICIAL: STEP 3 — same for both) ── */}
                {((registerType === 'individual' && currentStep === 6) || (registerType === 'official' && currentStep === 3)) && (
                    <form onSubmit={handleContinue} className="space-y-5 animate-in fade-in duration-200">

                        {/* Q1: Previous FMYD engagement */}
                        <div>
                            <label className="block text-sm font-bold text-gray-900 mb-2">
                                Have you previously participated in any FMYD programme? <span className="text-red-500">*</span>
                            </label>
                            <div className="grid grid-cols-2 gap-3 max-w-xs">
                                <button
                                    type="button"
                                    onClick={() => setPreviousEngagement('yes')}
                                    className={`py-2.5 px-4 rounded-xl border-2 text-sm font-semibold transition-all cursor-pointer text-center ${
                                        previousEngagement === 'yes'
                                            ? 'border-[#1A6B00] bg-emerald-50 text-[#1A6B00] shadow-xs'
                                            : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                                    }`}
                                >
                                    Yes
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setPreviousEngagement('no')}
                                    className={`py-2.5 px-4 rounded-xl border-2 text-sm font-semibold transition-all cursor-pointer text-center ${
                                        previousEngagement === 'no'
                                            ? 'border-[#1A6B00] bg-emerald-50 text-[#1A6B00] shadow-xs'
                                            : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                                    }`}
                                >
                                    No
                                </button>
                            </div>
                        </div>

                        {/* Q2: Why do you want to participate (150 words max) */}
                        <div>
                            <div className="flex items-center justify-between mb-1.5">
                                <label htmlFor="reason" className="block text-sm font-bold text-gray-900">
                                    Why do you want to participate? <span className="text-red-500">*</span>
                                </label>
                                <span className={`text-xs font-medium tabular-nums ${
                                    reason.trim().split(/\s+/).filter(Boolean).length > 150
                                        ? 'text-red-500'
                                        : 'text-gray-400'
                                }`}>
                                    {reason.trim() ? reason.trim().split(/\s+/).filter(Boolean).length : 0}/150 words
                                </span>
                            </div>
                            <textarea
                                id="reason"
                                rows={4}
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                placeholder="State your main motivation for participating..."
                                className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-[#1A6B00] focus:border-[#1A6B00] resize-none"
                            />
                            {errors.reason && <p className="text-xs text-red-600 mt-1 font-medium">{errors.reason}</p>}
                        </div>

                        {/* Q3: How do you intend to apply the outcome */}
                        <div>
                            <label htmlFor="application" className="block text-sm font-bold text-gray-900 mb-1.5">
                                How do you intend to apply the outcome? <span className="text-red-500">*</span>
                            </label>
                            <div className="relative">
                                <select
                                    id="application"
                                    value={application}
                                    onChange={(e) => setApplication(e.target.value)}
                                    className="w-full appearance-none px-3.5 py-2.5 text-sm border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1A6B00]/20 focus:border-[#1A6B00] pr-10 cursor-pointer transition-all"
                                >
                                    {applicationOptions.map(opt => (
                                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                                    ))}
                                </select>
                                <ChevronDown size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                            </div>
                        </div>

                        {/* Q4: Most urgent priorities — multi-select checkboxes */}
                        <div>
                            <label className="block text-sm font-bold text-gray-900 mb-2">
                                Most urgent priorities for youth development in Nigeria? <span className="text-red-500">*</span>
                                <span className="text-xs font-normal text-gray-500 ml-1">(select all that apply)</span>
                            </label>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                {urgentPriorityOptions.map(opt => {
                                    const isSelected = urgentPriorities.includes(opt.value);
                                    return (
                                        <label 
                                            key={opt.value} 
                                            className={`flex items-center gap-3 p-3.5 rounded-xl border-2 text-sm cursor-pointer transition-all duration-200 select-none ${
                                                isSelected 
                                                    ? 'border-[#1A6B00] bg-emerald-50/50 text-gray-900 font-semibold shadow-xs' 
                                                    : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300 hover:bg-gray-50/60'
                                            }`}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={isSelected}
                                                onChange={() => {
                                                    setUrgentPriorities(prev =>
                                                        prev.includes(opt.value)
                                                            ? prev.filter(v => v !== opt.value)
                                                            : [...prev, opt.value]
                                                    );
                                                }}
                                                className="rounded border-gray-300 text-[#1A6B00] focus:ring-[#1A6B00] w-4 h-4"
                                            />
                                            <span className="leading-snug">{opt.label}</span>
                                        </label>
                                    );
                                })}
                            </div>
                            {errors.urgentPriorities && (
                                <p className="text-xs text-red-600 mt-1.5 font-medium">{errors.urgentPriorities}</p>
                            )}
                        </div>

                        <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                            <button
                                type="button"
                                onClick={handleBack}
                                className="border border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold text-sm px-5 py-2.5 rounded-lg transition-all flex items-center gap-2 cursor-pointer"
                            >
                                <ArrowLeft size={16} />
                                <span>Back</span>
                            </button>
                            <button
                                type="submit"
                                className="bg-[#1A6B00] hover:bg-[#145200] text-white font-semibold text-sm px-6 py-2.5 rounded-lg transition-all flex items-center gap-2 shadow-xs cursor-pointer hover:scale-101"
                            >
                                <span>Continue to Review</span>
                                <ArrowRight size={16} />
                            </button>
                        </div>
                    </form>
                )}
        {/* â”€â”€ FINAL REVIEW STEP â”€â”€ */}
                {currentStep === totalSteps && (
                    <div className="space-y-6 animate-in fade-in duration-200">
                        <div className="border border-gray-200 rounded-xl overflow-hidden divide-y divide-gray-100 bg-white">
                            {/* Registering as */}
                            <div className="flex items-center justify-between py-3 px-4 sm:px-5">
                                <span className="text-xs sm:text-sm text-gray-500 font-medium">Registering as</span>
                                <span className="text-xs sm:text-sm font-bold text-gray-900">
                                    {registerType === 'individual' ? 'Individual youth' : 'Official of a body'}
                                </span>
                            </div>

                            {/* Youth Affiliation & Code */}
                            {registerType === 'individual' ? (
                                <>
                                    <div className="flex items-center justify-between py-3 px-4 sm:px-5">
                                        <span className="text-xs sm:text-sm text-gray-500 font-medium">Affiliation</span>
                                        <span className="text-xs sm:text-sm font-bold text-gray-900">
                                            {youthAffiliation === 'Partner NGO' ? youthNgoSearch : 'Federal Ministry of Youth Development (FMYD)'}
                                        </span>
                                    </div>
                                    {youthAffiliation === 'Partner NGO' && (
                                        <>
                                            <div className="flex items-center justify-between py-3 px-4 sm:px-5">
                                                <span className="text-xs sm:text-sm text-gray-500 font-medium">Organization code</span>
                                                <span className="text-xs sm:text-sm font-bold text-gray-900 font-mono">
                                                    {youthNgoCode}
                                                </span>
                                            </div>
                                            {isNinVerified && (
                                                <div className="flex items-center justify-between py-3 px-4 sm:px-5">
                                                    <span className="text-xs sm:text-sm text-gray-500 font-medium">NIN Verification</span>
                                                    <span className="text-xs sm:text-sm font-bold text-gray-900 font-mono flex items-center gap-1.5">
                                                        <span>â€¢â€¢â€¢â€¢â€¢â€¢â€¢{nin.slice(-4)}</span>
                                                        <span className="text-[10px] bg-emerald-100 text-[#1A6B00] px-1.5 py-0.5 rounded font-sans font-bold">Verified via OTP</span>
                                                    </span>
                                                </div>
                                            )}
                                        </>
                                    )}
                                </>
                            ) : (
                                <>
                                    <div className="flex items-center justify-between py-3 px-4 sm:px-5">
                                        <span className="text-xs sm:text-sm text-gray-500 font-medium">Type of body</span>
                                        <span className="text-xs sm:text-sm font-bold text-gray-900">
                                            {officialBodyType === 'mda' ? 'Public sector (MDA)' : 'Private sector (NGO)'}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between py-3 px-4 sm:px-5">
                                        <span className="text-xs sm:text-sm text-gray-500 font-medium">
                                            {officialBodyType === 'mda' ? 'Ministry / Department / Agency' : 'Organization'}
                                        </span>
                                        <span className="text-xs sm:text-sm font-bold text-gray-900">
                                            {officialBodySearch}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between py-3 px-4 sm:px-5">
                                        <span className="text-xs sm:text-sm text-gray-500 font-medium">Department</span>
                                        <span className="text-xs sm:text-sm font-bold text-gray-900">
                                            {officialDepartment}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between py-3 px-4 sm:px-5">
                                        <span className="text-xs sm:text-sm text-gray-500 font-medium">Years of experience</span>
                                        <span className="text-xs sm:text-sm font-bold text-gray-900">
                                            {officialExperience} {Number(officialExperience) === 1 ? 'year' : 'years'}
                                        </span>
                                    </div>
                                </>
                            )}

                            {/* Full name */}
                            <div className="flex items-center justify-between py-3 px-4 sm:px-5">
                                <span className="text-xs sm:text-sm text-gray-500 font-medium">Full name</span>
                                <span className="text-xs sm:text-sm font-bold text-gray-900">
                                    {fullName}
                                </span>
                            </div>

                            {/* Phone */}
                            <div className="flex items-center justify-between py-3 px-4 sm:px-5">
                                <span className="text-xs sm:text-sm text-gray-500 font-medium">Phone number</span>
                                <span className="text-xs sm:text-sm font-bold text-gray-900">
                                    {phone}
                                </span>
                            </div>

                            {/* Email */}
                            <div className="flex items-center justify-between py-3 px-4 sm:px-5">
                                <span className="text-xs sm:text-sm text-gray-500 font-medium">
                                    {registerType === 'official' ? 'Official email' : 'Email'}
                                </span>
                                <span className="text-xs sm:text-sm font-bold text-gray-900">
                                    {email}
                                </span>
                            </div>

                            {/* Youth Location & Demographics in Review */}
                            {registerType === 'individual' && (
                                <>
                                    <div className="flex items-center justify-between py-3 px-4 sm:px-5">
                                        <span className="text-xs sm:text-sm text-gray-500 font-medium">Residence</span>
                                        <span className="text-xs sm:text-sm font-bold text-gray-900">
                                            {lgaOfResidence}, {stateOfResidence}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between py-3 px-4 sm:px-5">
                                        <span className="text-xs sm:text-sm text-gray-500 font-medium">Origin</span>
                                        <span className="text-xs sm:text-sm font-bold text-gray-900">
                                            {lgaOfOrigin}, {stateOfOrigin}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between py-3 px-4 sm:px-5">
                                        <span className="text-xs sm:text-sm text-gray-500 font-medium">Education</span>
                                        <span className="text-xs sm:text-sm font-bold text-gray-900">
                                            {educationLevelOptions.find(e => e.value === educationLevel)?.label || educationLevel}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between py-3 px-4 sm:px-5">
                                        <span className="text-xs sm:text-sm text-gray-500 font-medium">Skills / Trade</span>
                                        <span className="text-xs sm:text-sm font-bold text-gray-900">
                                            {skillsInterest}
                                        </span>
                                    </div>
                                </>
                            )}

                            {/* Target Programme (Single programme) */}
                            <div className="flex items-center justify-between py-3 px-4 sm:px-5">
                                <span className="text-xs sm:text-sm text-gray-500 font-medium">Programme</span>
                                <span className="text-xs sm:text-sm font-bold text-[#1A6B00]">
                                    National Validation and Adoption Workshop on the National Youth Policy (2026–2030)
                                </span>
                            </div>

                            {/* Q1: Previous FMYD Engagement */}
                            <div className="flex items-center justify-between py-3 px-4 sm:px-5">
                                <span className="text-xs sm:text-sm text-gray-500 font-medium">Previous FMYD Programme Participation</span>
                                <span className="text-xs sm:text-sm font-bold text-gray-900">
                                    {previousEngagement === 'yes' ? 'Yes' : 'No'}
                                </span>
                            </div>

                            {/* Q2: Motivation (150 words max) */}
                            <div className="py-3 px-4 sm:px-5">
                                <span className="text-xs sm:text-sm text-gray-500 font-medium block mb-0.5">Motivation for participating</span>
                                <p className="text-xs sm:text-sm text-gray-900 font-medium italic">
                                    &ldquo;{reason}&rdquo;
                                </p>
                            </div>

                            {/* Q3: Application of Outcome */}
                            <div className="flex items-center justify-between py-3 px-4 sm:px-5">
                                <span className="text-xs sm:text-sm text-gray-500 font-medium">Application of Outcome</span>
                                <span className="text-xs sm:text-sm font-bold text-gray-900">
                                    {applicationOptions.find(o => o.value === application)?.label || application}
                                </span>
                            </div>

                            {/* Q4: Most Urgent Priorities */}
                            <div className="py-3 px-4 sm:px-5">
                                <span className="text-xs sm:text-sm text-gray-500 font-medium block mb-1">Most Urgent Youth Priorities</span>
                                <div className="flex flex-wrap gap-1.5">
                                    {urgentPriorities.length > 0 ? (
                                        urgentPriorities.map(p => {
                                            const label = urgentPriorityOptions.find(o => o.value === p)?.label || p;
                                            return (
                                                <span key={p} className="text-[11px] bg-emerald-50 text-[#1A6B00] border border-emerald-200/80 font-semibold px-2 py-0.5 rounded">
                                                    {label}
                                                </span>
                                            );
                                        })
                                    ) : (
                                        <span className="text-xs text-gray-400 italic">None selected</span>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Confirmation notice */}
                        {registerType === 'official' ? (
                            <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-3.5 flex items-start gap-3">
                                <MailCheck size={18} className="text-amber-700 shrink-0 mt-0.5" />
                                <p className="text-xs text-amber-900 leading-relaxed">
                                    After submitting, an activation message will be sent to <strong>{email}</strong>. You will need to click the link inside to confirm your official address before your registration is finalized.
                                </p>
                            </div>
                        ) : (
                            <div className="bg-gray-50 border border-gray-200/80 rounded-xl p-3.5 flex items-start gap-3">
                                <CheckCircle2 size={18} className="text-[#1A6B00] shrink-0 mt-0.5" />
                                <p className="text-xs text-gray-600 leading-relaxed">
                                    Please verify your details above. If anything needs adjusting, click <strong>Back</strong>. When ready, click <strong>Submit registration</strong>.
                                </p>
                            </div>
                        )}

                        {/* Action Buttons */}
                        <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                            <button
                                type="button"
                                onClick={handleBack}
                                className="border border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold text-sm px-5 py-2.5 rounded-lg transition-all flex items-center gap-2 cursor-pointer"
                            >
                                <ArrowLeft size={16} />
                                <span>Back</span>
                            </button>
                            <button
                                type="button"
                                onClick={handleFinalSubmit}
                                disabled={isSubmitting}
                                className="bg-[#1A6B00] hover:bg-[#145200] text-white font-semibold text-sm px-6 py-2.5 rounded-lg transition-all flex items-center gap-2 shadow-xs cursor-pointer hover:scale-101 disabled:opacity-70 disabled:cursor-not-allowed"
                            >
                                {isSubmitting ? (
                                    <span>Submitting...</span>
                                ) : (
                                    <>
                                        <span>Submit registration</span>
                                        <Check size={16} />
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}












