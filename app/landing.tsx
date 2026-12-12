/**
 * Public landing page, following the VIAN Academy Canva design: header + nav, hero, education programs,
 * enrolment schedule, instructors and courses (live from Supabase), legal info, sponsors, partners, contact.
 * Guests land here from "/"; signed-in users go straight to the app tabs.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ImageBackground,
  Image,
  ImageSourcePropType,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { FontAwesome, Ionicons } from '@expo/vector-icons';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { COURSE_CARD_SELECT, DEFAULT_THUMBNAIL } from '@/lib/api';
import { formatCompact, formatVND, fullName } from '@/lib/format';
import { errorMessage } from '@/lib/notify';
import { Avatar, ErrorState, Loading } from '@/components/ui/kit';
import { Footer } from '@/components/ui/footer';
import type { Course, CourseLevel, Profile } from '@/lib/types';

/** Palette taken from the Canva design. */
const C = {
  red: '#D3011E',
  darkRed: '#92070C',
  accent: '#E52D27',
  ink: '#221E1E',
  gray: '#737373',
  light: '#EEEEF0',
  border: '#E5E5E8',
  navy: '#002F69',
};

type IconName = keyof typeof Ionicons.glyphMap;
type Instructor = Pick<Profile, 'id' | 'first_name' | 'last_name' | 'avatar_url' | 'bio' | 'degree' | 'experience_years'>;
interface InstructorStats extends Instructor {
  courses: number;
  students: number;
  rating: number;
}

const LEVEL_LABEL: Record<CourseLevel, string> = { beginner: 'Cơ bản', intermediate: 'Trung cấp', advanced: 'Nâng cao' };

/** "Chương trình giáo dục" + "Lịch khai giảng" content from the design. */
const PROGRAMS: {
  title: string;
  summary: string;
  heading: string;
  image: ImageSourcePropType;
  intro?: string;
  points: string[];
  schedule: string;
}[] = [
  {
    title: 'Khóa học IT Comtor tiếng Hàn',
    heading: 'Khóa học IT Comtor',
    image: require('@/assets/images/landing/program-it-comtor.png'),
    summary:
      'Lớp học dành cho học viên muốn trở thành thông dịch viên trong lĩnh vực công nghệ thông tin. IT Comtor hỗ trợ trao đổi thông tin giữa đội dự án và khách hàng trở nên thông suốt, là cầu nối về văn hoá và yêu cầu của cả hai bên.\nLợi ích: mở rộng kiến thức chuyên ngành, tăng cường khả năng giao tiếp và thông dịch, tăng thu nhập, mở rộng cơ hội làm thêm trong lĩnh vực công nghệ.',
    intro: '🚀 Chinh phục IT Comtor tiếng Hàn chỉ trong 3 tháng',
    points: [
      '👩‍🏫 Đội ngũ giảng viên tận tâm, am hiểu lĩnh vực công nghệ và xu hướng thị trường',
      '🤭 Vừa học vừa “hành” với “1001” tình huống thực tế từ dự án thật',
      '🧑‍💻 Cơ hội thực tập ngay sau khi tốt nghiệp tại cả Việt Nam - Hàn Quốc',
    ],
    schedule: "24 buổi, 1h30'/buổi (3 tháng)",
  },
  {
    title: 'Lớp dịch tiếng Hàn chuyên sâu',
    heading: 'Dịch tiếng Hàn chuyên sâu',
    image: require('@/assets/images/landing/program-korean-translation.png'),
    summary:
      'Lớp tiếng Hàn được dạy bởi giáo viên nhiều kinh nghiệm, khả năng sư phạm tốt, bài giảng gần gũi dễ hiểu, có liên hệ thực tế. Khóa học chuyên sâu về các nghiệp vụ trong lĩnh vực biên, phiên dịch.',
    points: [
      '✓ Khóa học dịch với cô giáo nhiều năm kinh nghiệm trong nghề biên, phiên dịch.',
      '✓ Nắm vững các thuật ngữ chuyên ngành.',
      '✓ Được thực hành biên phiên dịch dưới sự chỉ dẫn của các mentor dày dặn kinh nghiệm.',
      '✓ Tham gia các buổi đào tạo toàn diện về kỹ năng mềm/kỹ năng chuyên môn liên quan đến ngành nghề.',
    ],
    schedule: "24 buổi, 1h30'/buổi (3 tháng)",
  },
  {
    title: 'Chuyên sâu quản trị dự án, phân tích kinh doanh',
    heading: 'Khóa học PM, BA',
    image: require('@/assets/images/landing/program-pm-ba.png'),
    summary:
      'Khóa học chuyên sâu về quản trị dự án (PM) và phân tích nghiệp vụ (BA), giảng dạy bởi giảng viên có chứng chỉ PMP hoặc Scrum Master.',
    points: [
      '✓ Giảng viên có nhiều kinh nghiệm giảng dạy, có chứng chỉ PMP hoặc Scrum Master.',
      '✓ Học viên luôn được quan tâm và hỗ trợ sửa bài tập cũng như nhận tư vấn từ phía giáo viên.',
    ],
    schedule: 'Liên hệ',
  },
];

/** Core teaching staff from the design ("Thông tin giảng viên"). */
const STAFF: { name: string; photo: ImageSourcePropType; points: string[] }[] = [
  {
    name: 'Thầy Jin Seong Woo',
    photo: require('@/assets/images/landing/instructor-jin-seong-woo.png'),
    points: [
      'Tiến sĩ Đại học ChungAng',
      'Chuyên gia khởi nghiệp các dự án AI, Big Data',
      'Hỗ trợ các dự án liên quan đến giáo dục và AI trong chăm sóc sức khỏe',
    ],
  },
  {
    name: 'Thầy Kevin Nguyễn',
    photo: require('@/assets/images/landing/instructor-kevin-nguyen.png'),
    points: [
      'Tiến sĩ Đại học Seoul Tech',
      'Giảng viên khoa Kỹ thuật phần mềm, Đại học FPT',
      'Quản trị dự án & thẩm định của quỹ đầu tư mạo hiểm SM Vina tại Hàn Quốc',
    ],
  },
  {
    name: 'Cô Dương Thu Hương',
    photo: require('@/assets/images/landing/instructor-duong-thu-huong.png'),
    points: [
      'Thạc sĩ Quản trị kinh doanh, Đại học Soongsil',
      'Hơn 10 năm kinh nghiệm đào tạo tiếng Hàn thực chiến cho các doanh nghiệp lớn',
      'Chuyên tư vấn chiến lược và phát triển thị trường cho doanh nghiệp Việt Nam và Hàn Quốc',
    ],
  },
  {
    name: 'Cô Nguyễn Thị Nhã Uyên',
    photo: require('@/assets/images/landing/instructor-nguyen-thi-nha-uyen.png'),
    points: [
      'Thạc sĩ ngành Quản trị AI, Đại học Yonsei',
      'BA và phiên dịch viên chuyên nghiệp cho các dự án giáo dục và IT',
      '3 năm kinh nghiệm đào tạo tiếng Hàn ngành IT',
    ],
  },
  {
    name: 'Thầy Phạm Hùng Thấm',
    photo: require('@/assets/images/landing/instructor-pham-hung-tham.png'),
    points: [
      'BrSE tại Công ty Shinhan ES',
      'Cựu du học sinh tiếng tại Hàn Quốc, đạt TOPIK 6 sau 1,5 năm',
      'Ajou University, ngành Cyber Security; Global Business tại Hansung University',
      'Top 3 chương trình đào tạo nhân lực IT do NIPA tổ chức tại Hàn Quốc',
    ],
  },
];

/** "Các khoá học về CNTT tại VIAN Academy" table from the design. */
const CATALOG: { title: string; icon: IconName; rows: [string, string][] }[] = [
  {
    title: 'Khoá học IT Comtor',
    icon: 'chatbubbles-outline',
    rows: [
      ['Giáo trình', 'Giáo trình về IT Comtor chuẩn quốc tế từ cơ bản đến chuyên sâu'],
      ['Số buổi', '24 buổi học'],
      ['Giảng viên', 'Giảng viên người Việt và người Hàn trực tiếp giảng dạy'],
    ],
  },
  {
    title: 'Khoá học tiếng Hàn cho IT',
    icon: 'code-slash-outline',
    rows: [
      ['Nội dung', 'Dành cho người Việt đang làm IT mong muốn học thêm tiếng Hàn về chuyên ngành IT'],
      ['Đối tượng', 'Làm về lĩnh vực công nghệ, chưa biết hoặc đã có kiến thức về tiếng Hàn'],
      ['Giảng viên', 'Giảng viên người Việt có nhiều năm kinh nghiệm trong lĩnh vực công nghệ'],
    ],
  },
  {
    title: 'Khoá học tiếng Hàn văn phòng',
    icon: 'briefcase-outline',
    rows: [
      ['Nội dung', 'Từ vựng liên quan đến văn phòng, văn hoá làm việc của người Hàn, cách giao tiếp hiệu quả trong môi trường công sở'],
      ['Đối tượng', 'Người Việt có định hướng đi làm và phát triển sự nghiệp tại Hàn Quốc'],
      ['Giảng viên', 'Giảng viên người Việt có kinh nghiệm giảng dạy và sinh sống tại Hàn Quốc lâu năm'],
    ],
  },
];
const CATALOG_GOALS = [
  'Cập nhật các xu hướng mới nhất, hiện đại nhất phục vụ cho công việc tại thị trường Hàn Quốc và Việt Nam',
  'Nắm vững các ngôn ngữ lập trình từ cơ bản đến chuyên sâu',
  'Có kỹ năng và kinh nghiệm dịch tài liệu liên quan đến công việc',
  'Trải nghiệm các dự án thực tế, làm việc trực tiếp cùng khách hàng Hàn Quốc',
  'Được định hướng nghề nghiệp phù hợp với bản thân',
  'Nội dung chương trình thực tiễn, áp dụng các kiến thức vào thực tế',
];

type Logo = { name: string; image: ImageSourcePropType };
const LEGAL: Logo[] = [
  { name: 'Đăng ký kinh doanh tại Việt Nam', image: require('@/assets/images/landing/legal-business-vn.png') },
  { name: 'Đăng ký kinh doanh tại Hàn Quốc', image: require('@/assets/images/landing/legal-business-kr.png') },
  { name: 'MOU', image: require('@/assets/images/landing/legal-mou.png') },
];
const SPONSORS: Logo[] = [
  { name: 'Mạng lưới đổi mới sáng tạo tại Hàn Quốc', image: require('@/assets/images/landing/sponsor-vink.png') },
  { name: 'Trung tâm đổi mới sáng tạo quốc gia', image: require('@/assets/images/landing/sponsor-nic.png') },
  { name: 'The University of Utah Global Campus', image: require('@/assets/images/landing/sponsor-utah.png') },
];
const PARTNERS: Logo[] = [
  { name: 'Công ty phần mềm MOR', image: require('@/assets/images/landing/partner-mor.png') },
  { name: 'Tokyo Tech Lab', image: require('@/assets/images/landing/partner-tokyo-tech-lab.png') },
  { name: 'FPT Education', image: require('@/assets/images/landing/partner-fpt.png') },
];

const CONTACT = {
  phoneVN: '+84-988-917-990',
  phoneKR: '+82-10-8688-1590',
  email: 'viansolutions.kr@gmail.com',
  website: 'https://viansolution.com',
  addressKR: '서울시 마포구 공덕동 새창로 11, 12 층',
  addressVN: 'Số 3 ngách 168/97 đường Kim Giang, quận Hoàng Mai, Hà Nội',
};

const MAX_WIDTH = 1200;
type SectionKey = 'programs' | 'catalog' | 'schedule' | 'instructors' | 'students' | 'courses' | 'contact';

export default function LandingScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const { width } = useWindowDimensions();
  const isWide = width >= 960;
  const columns = width >= 1100 ? 4 : width >= 760 ? 3 : width >= 520 ? 2 : 1;
  const cardWidth = `${100 / columns}%` as const;

  const scrollRef = useRef<ScrollView>(null);
  const sectionY = useRef<Partial<Record<SectionKey, number>>>({});

  const [courses, setCourses] = useState<Course[]>([]);
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [category, setCategory] = useState<string | null>(null);
  const [instructorId, setInstructorId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([
      supabase.from('courses').select(COURSE_CARD_SELECT).eq('status', 'published')
        .order('total_enrollments', { ascending: false }).order('rating', { ascending: false }).limit(60),
      supabase.from('public_profiles')
        .select('id, first_name, last_name, avatar_url, bio, degree, experience_years')
        .eq('role', 'instructor'),
    ]).then(([c, p]) => {
      if (cancelled) return;
      const e = c.error ?? p.error;
      setError(e ? errorMessage(e) : null);
      setCourses((c.data as unknown as Course[]) ?? []);
      setInstructors((p.data as unknown as Instructor[]) ?? []);
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [reloadKey]);

  // Only instructors with at least one published course are shown, ranked by students taught.
  const instructorStats = useMemo<InstructorStats[]>(() => {
    const byId = new Map<string, InstructorStats>();
    for (const i of instructors) byId.set(i.id, { ...i, courses: 0, students: 0, rating: 0 });
    const ratings = new Map<string, { sum: number; n: number }>();
    for (const c of courses) {
      const s = byId.get(c.instructor_id);
      if (!s) continue;
      s.courses += 1;
      s.students += c.total_enrollments ?? 0;
      if (Number(c.rating) > 0) {
        const r = ratings.get(c.instructor_id) ?? { sum: 0, n: 0 };
        r.sum += Number(c.rating);
        r.n += 1;
        ratings.set(c.instructor_id, r);
      }
    }
    for (const [id, r] of ratings) byId.get(id)!.rating = r.sum / r.n;
    return [...byId.values()].filter((s) => s.courses > 0).sort((a, b) => b.students - a.students);
  }, [courses, instructors]);

  const categories = useMemo(
    () => [...new Set(courses.map((c) => c.category?.name).filter((n): n is string => !!n))].sort(),
    [courses],
  );

  const visibleCourses = useMemo(() => {
    const q = query.trim().toLowerCase();
    return courses.filter((c) =>
      (!category || c.category?.name === category) &&
      (!instructorId || c.instructor_id === instructorId) &&
      (!q || c.title.toLowerCase().includes(q) || fullName(c.instructor, '').toLowerCase().includes(q)));
  }, [courses, category, instructorId, query]);

  // Shows "—" until the data is in, so a failed load never reads as "0 students".
  const totals = useMemo(() => {
    const fmt = (n: number) => (loading || error ? '—' : formatCompact(n));
    return {
      courses: fmt(courses.length),
      instructors: fmt(instructorStats.length),
      students: fmt(courses.reduce((n, c) => n + (c.total_enrollments ?? 0), 0)),
      lessons: fmt(courses.reduce((n, c) => n + (c.total_lessons ?? 0), 0)),
    };
  }, [courses, instructorStats, loading, error]);

  const scrollTo = useCallback((key: SectionKey) => {
    setMenuOpen(false);
    scrollRef.current?.scrollTo({ y: Math.max(0, (sectionY.current[key] ?? 0) - 12), animated: true });
  }, []);
  const track = (key: SectionKey) => (e: { nativeEvent: { layout: { y: number } } }) => {
    sectionY.current[key] = e.nativeEvent.layout.y;
  };

  const consult = (subject = 'Đăng ký nhận tư vấn') =>
    router.push({ pathname: '/(details)/support', params: { subject } });
  const openCourse = (id: number) =>
    router.push({ pathname: '/(details)/course-detail', params: { id: String(id) } });
  const showInstructorCourses = (id: string) => {
    setInstructorId(id);
    setCategory(null);
    setQuery('');
    scrollTo('courses');
  };
  const selectedInstructor = instructorStats.find((i) => i.id === instructorId);

  const NAV: { label: string; onPress: () => void }[] = [
    { label: 'KHÓA HỌC', onPress: () => scrollTo('catalog') },
    { label: 'LỊCH KHAI GIẢNG', onPress: () => scrollTo('schedule') },
    { label: 'ĐỘI NGŨ ĐÀO TẠO', onPress: () => scrollTo('instructors') },
    { label: 'HỌC VIÊN', onPress: () => scrollTo('students') },
    { label: 'THƯ VIỆN', onPress: () => router.push('/courses') },
  ];

  return (
    <View style={styles.root}>
      {/* Top strip */}
      <View style={styles.topStrip}>
        <View style={[styles.inner, styles.topStripInner]}>
          <Text style={styles.topStripTitle}>Tiếng Hàn trực tuyến</Text>
          {isWide ? (
            <View style={styles.searchBox}>
              <Ionicons name="search" size={16} color={C.gray} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                onSubmitEditing={() => scrollTo('courses')}
                placeholder="Tìm kiếm..."
                placeholderTextColor={C.gray}
                style={styles.searchInput}
                accessibilityLabel="Tìm kiếm khóa học"
                returnKeyType="search"
              />
            </View>
          ) : null}
          <View style={styles.topStripLinks}>
            {session ? (
              <TouchableOpacity onPress={() => router.replace('/(tabs)')}><Text style={styles.topStripLink}>Vào học</Text></TouchableOpacity>
            ) : (
              <>
                <TouchableOpacity onPress={() => router.push('/(auth)/login')}><Text style={styles.topStripLink}>Đăng nhập</Text></TouchableOpacity>
                <Text style={styles.topStripLink}>|</Text>
                <TouchableOpacity onPress={() => router.push('/(auth)/register')}><Text style={styles.topStripLink}>Đăng ký</Text></TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </View>

      {/* Header */}
      <View style={styles.header}>
        <View style={[styles.inner, styles.headerInner]}>
          <TouchableOpacity onPress={() => scrollRef.current?.scrollTo({ y: 0, animated: true })} accessibilityRole="link">
            <Text style={styles.logo}>VIAN ACADEMY</Text>
          </TouchableOpacity>
          {isWide ? (
            <View style={styles.nav}>
              {NAV.map((n) => (
                <TouchableOpacity key={n.label} onPress={n.onPress} accessibilityRole="link" style={styles.navItem}>
                  <Text style={styles.navText}>{n.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <TouchableOpacity style={styles.consultBtn} onPress={() => consult()}>
              <Text style={styles.consultText}>{isWide ? 'ĐĂNG KÍ NHẬN TƯ VẤN' : 'TƯ VẤN'}</Text>
            </TouchableOpacity>
            {!isWide ? (
              <TouchableOpacity onPress={() => setMenuOpen((o) => !o)} accessibilityLabel="Menu" style={{ padding: 6 }}>
                <Ionicons name={menuOpen ? 'close' : 'menu'} size={26} color={C.ink} />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
        {!isWide && menuOpen ? (
          <View style={styles.mobileMenu}>
            {NAV.map((n) => (
              <TouchableOpacity key={n.label} onPress={n.onPress} style={styles.mobileMenuItem}>
                <Text style={styles.navText}>{n.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : null}
      </View>

      <ScrollView ref={scrollRef} style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        {/* Hero */}
        <ImageBackground source={{ uri: courses[0]?.thumbnail_url || DEFAULT_THUMBNAIL }} style={styles.hero} resizeMode="cover">
          <View style={styles.heroOverlay} />
          <View style={[styles.inner, styles.heroInner]}>
            <Text style={[styles.heroKicker, isWide && { fontSize: 30 }]}>CHUYÊN ĐÀO TẠO NGUỒN NHÂN LỰC</Text>
            <Text style={[styles.heroTitle, isWide && { fontSize: 50, lineHeight: 60 }]}>CHẤT LƯỢNG CAO CHO THỊ TRƯỜNG HÀN QUỐC</Text>
            <Text style={styles.heroTagline}>Kiến thức cập nhật liên tục</Text>
            <View style={styles.heroButtons}>
              <TouchableOpacity style={[styles.btn, { backgroundColor: C.red }]} onPress={() => scrollTo('programs')}>
                <Text style={styles.btnText}>Xem khóa học</Text>
                <Ionicons name="arrow-forward" size={18} color="#FFF" />
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btn, styles.btnGhost]} onPress={() => consult()}>
                <Text style={styles.btnText}>Đăng kí nhận tư vấn</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity onPress={() => Linking.openURL(CONTACT.website)}>
              <Text style={styles.heroLink}>viansolution.com</Text>
            </TouchableOpacity>
          </View>
        </ImageBackground>

        {/* Stats (HỌC VIÊN) */}
        <View style={[styles.inner, styles.statsRow]} onLayout={track('students')}>
          <Stat icon="people-outline" value={totals.students} label="Lượt học viên" />
          <Stat icon="book-outline" value={totals.courses} label="Khóa học trực tuyến" />
          <Stat icon="school-outline" value={totals.instructors} label="Giảng viên" />
          <Stat icon="play-circle-outline" value={totals.lessons} label="Bài học" />
        </View>

        {/* Chương trình giáo dục */}
        <View style={styles.section} onLayout={track('programs')}>
          <View style={[styles.inner, isWide && { flexDirection: 'row', gap: 48 }]}>
            <View style={isWide ? { width: 340 } : { marginBottom: 24 }}>
              <Text style={styles.bigHeading}>Chương trình giáo dục</Text>
              <Text style={styles.bigHeadingSub}>
                Đào tạo nguồn nhân lực chất lượng cao cho thị trường Hàn Quốc: tiếng Hàn chuyên ngành IT, biên phiên dịch và quản trị dự án.
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              {PROGRAMS.map((p, i) => (
                <View key={p.title} style={[styles.programRow, i === PROGRAMS.length - 1 && { borderBottomWidth: 0 }]}>
                  <Text style={styles.programNumber}>{String(i + 1).padStart(2, '0')}</Text>
                  <View style={{ flex: 1, gap: 8 }}>
                    <Text style={[styles.programTitle, i === 0 && { color: C.accent }]}>{p.title.toUpperCase()}</Text>
                    <Text style={styles.programText}>{p.summary}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* Các khoá học về CNTT */}
        <View style={styles.section} onLayout={track('catalog')}>
          <View style={styles.inner}>
            <SectionHeading title="Các khoá học về CNTT tại VIAN Academy"
              text="Cam kết đầu ra - Tự tin làm việc cùng doanh nghiệp nước ngoài" />
            <View style={styles.grid}>
              {CATALOG.map((c) => (
                <View key={c.title} style={[styles.cell, { width: columns >= 3 ? '33.33%' : '100%' }]}>
                  <View style={styles.catalogCard}>
                    <View style={styles.catalogHead}>
                      <Ionicons name={c.icon} size={22} color="#FFF" />
                      <Text style={styles.catalogTitle}>{c.title.toUpperCase()}</Text>
                    </View>
                    {c.rows.map(([label, value], idx) => (
                      <View key={label} style={[styles.catalogRow, idx === c.rows.length - 1 && { borderBottomWidth: 0 }]}>
                        <Text style={styles.catalogLabel}>{label}</Text>
                        <Text style={styles.catalogValue}>{value}</Text>
                      </View>
                    ))}
                    <TouchableOpacity style={styles.catalogBtn} onPress={() => consult(`Tư vấn: ${c.title}`)}>
                      <Text style={styles.linkBtnText}>Nhận tư vấn →</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
            <View style={styles.goals}>
              <Text style={styles.goalsTitle}>MỤC TIÊU KHOÁ HỌC - CAM KẾT ĐẦU RA</Text>
              <View style={styles.grid}>
                {CATALOG_GOALS.map((g) => (
                  <View key={g} style={[styles.goalItem, { width: isWide ? '50%' : '100%' }]}>
                    <Ionicons name="checkmark-circle" size={20} color={C.red} />
                    <Text style={styles.goalText}>{g}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        </View>

        {/* Lịch khai giảng */}
        <View style={[styles.section, { backgroundColor: C.light }]} onLayout={track('schedule')}>
          <View style={styles.inner}>
            <SectionHeading title="Lịch khai giảng" text="Các lớp đang chiêu sinh. Để lại thông tin để được tư vấn lộ trình và học phí." />
            {PROGRAMS.map((p, i) => (
              <View key={p.heading} style={[styles.scheduleCard, isWide && { flexDirection: i % 2 ? 'row-reverse' : 'row' }]}>
                <Image source={p.image} style={[styles.scheduleImage, isWide ? { width: 420 } : { aspectRatio: 3 / 2 }]}
                  resizeMode="cover" accessibilityLabel={p.heading} />
                <View style={styles.scheduleBody}>
                  <Text style={styles.scheduleTitle}>{p.heading}</Text>
                  {p.intro ? <Text style={styles.scheduleIntro}>{p.intro}</Text> : null}
                  {p.points.map((pt) => <Text key={pt} style={styles.schedulePoint}>{pt}</Text>)}
                  <View style={styles.scheduleInfo}>
                    <InfoRow label="THỜI GIAN" value={p.schedule.toUpperCase()} />
                    <InfoRow label="TRẠNG THÁI" value="ĐANG CHIÊU SINH" highlight />
                    <InfoRow label="HỌC PHÍ" value="XEM CHI TIẾT" />
                  </View>
                  <TouchableOpacity style={styles.registerBtn} onPress={() => consult(`Đăng ký: ${p.heading}`)}>
                    <Text style={styles.registerText}>ĐĂNG KÝ</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Đội ngũ đào tạo */}
        <View style={styles.section} onLayout={track('instructors')}>
          <View style={styles.inner}>
            <SectionHeading title="Đội ngũ đào tạo"
              text="Giảng viên tận tâm, am hiểu lĩnh vực công nghệ và xu hướng thị trường, trực tiếp xây dựng nội dung khóa học." />
            <View style={styles.grid}>
              {STAFF.map((t) => (
                <View key={t.name} style={[styles.cell, { width: columns >= 3 ? '33.33%' : '100%' }]}>
                  <View style={styles.staffCard}>
                    <View style={styles.staffPhotoWrap}>
                      <Image source={t.photo} style={styles.staffPhoto} resizeMode="contain" accessibilityLabel={t.name} />
                    </View>
                    <View style={styles.staffBody}>
                      <Text style={styles.staffName}>{t.name}</Text>
                      {t.points.map((pt) => (
                        <View key={pt} style={styles.staffPoint}>
                          <View style={styles.staffDot} />
                          <Text style={styles.staffPointText}>{pt}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                </View>
              ))}
            </View>

            {!loading && !error && instructorStats.length ? (
              <>
                <Text style={styles.subHeading}>Giảng viên khóa học trực tuyến</Text>
                <View style={styles.grid}>
                    {instructorStats.map((i) => (
                      <View key={i.id} style={[styles.cell, { width: cardWidth }]}>
                        <View style={styles.instructorCard}>
                          <View style={styles.avatarRing}><Avatar uri={i.avatar_url} user={i} size={96} /></View>
                          <Text style={styles.instructorName}>{fullName(i)}</Text>
                          {i.degree ? <Text style={styles.instructorDegree} numberOfLines={2}>{i.degree}</Text> : null}
                          {i.experience_years ? <Text style={styles.instructorExp}>{i.experience_years} năm kinh nghiệm</Text> : null}
                          {i.bio ? <Text style={styles.instructorBio} numberOfLines={4}>{i.bio}</Text> : null}
                          <View style={styles.instructorStats}>
                            <MiniStat icon="star" value={i.rating ? i.rating.toFixed(1) : '—'} color="#F5B400" />
                            <MiniStat icon="users" value={formatCompact(i.students)} />
                            <MiniStat icon="book" value={String(i.courses)} />
                          </View>
                          <TouchableOpacity style={styles.linkBtn} onPress={() => showInstructorCourses(i.id)}>
                            <Text style={styles.linkBtnText}>Xem khóa học →</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    ))}
                </View>
              </>
            ) : null}
          </View>
        </View>

        {loading ? <Loading /> : error ? (
          <View style={[styles.inner, { padding: 24 }]}><ErrorState message={error} onRetry={() => setReloadKey((k) => k + 1)} /></View>
        ) : (
          <>
            {/* Khóa học trực tuyến */}
            <View style={[styles.section, { backgroundColor: '#FAFAFB' }]} onLayout={track('courses')}>
              <View style={styles.inner}>
                <SectionHeading title="Khóa học trực tuyến" text="Học mọi lúc, mọi nơi. Bấm vào khóa học để xem đề cương chi tiết và học thử." />
                {!isWide ? (
                  <View style={[styles.searchBox, { alignSelf: 'stretch', marginBottom: 12, borderColor: C.border, borderWidth: 1 }]}>
                    <Ionicons name="search" size={16} color={C.gray} />
                    <TextInput value={query} onChangeText={setQuery} placeholder="Tìm kiếm..." placeholderTextColor={C.gray}
                      style={styles.searchInput} accessibilityLabel="Tìm kiếm khóa học" />
                  </View>
                ) : null}
                <View style={styles.chips}>
                  <Chip label="Tất cả" active={!category && !instructorId} onPress={() => { setCategory(null); setInstructorId(null); }} />
                  {categories.map((c) => (
                    <Chip key={c} label={c} active={category === c} onPress={() => setCategory(category === c ? null : c)} />
                  ))}
                  {selectedInstructor ? <Chip label={`GV: ${fullName(selectedInstructor)}  ✕`} active onPress={() => setInstructorId(null)} /> : null}
                  {query.trim() ? <Chip label={`“${query.trim()}”  ✕`} active onPress={() => setQuery('')} /> : null}
                </View>

                {visibleCourses.length ? (
                  <View style={styles.grid}>
                    {visibleCourses.map((c) => (
                      <View key={c.course_id} style={[styles.cell, { width: cardWidth }]}>
                        <TouchableOpacity style={styles.courseCard} onPress={() => openCourse(c.course_id)} accessibilityRole="button" accessibilityLabel={c.title}>
                          <Image source={{ uri: c.thumbnail_url || DEFAULT_THUMBNAIL }} style={styles.courseImage} />
                          {c.level ? <Text style={styles.levelBadge}>{LEVEL_LABEL[c.level]}</Text> : null}
                          <View style={styles.courseBody}>
                            {c.category?.name ? <Text style={styles.courseCategory}>{c.category.name.toUpperCase()}</Text> : null}
                            <Text style={styles.courseTitle} numberOfLines={2}>{c.title}</Text>
                            {c.short_description ? <Text style={styles.courseDesc} numberOfLines={2}>{c.short_description}</Text> : null}
                            <View style={styles.courseInstructor}>
                              <Avatar uri={c.instructor?.avatar_url} user={c.instructor} size={24} />
                              <Text style={styles.courseInstructorName} numberOfLines={1}>{fullName(c.instructor, 'VIAN Academy')}</Text>
                            </View>
                            <View style={styles.courseMeta}>
                              <Text style={styles.metaText}><Ionicons name="play-circle-outline" size={13} /> {c.total_lessons} bài</Text>
                              {Number(c.duration_hours) > 0 ? <Text style={styles.metaText}><Ionicons name="time-outline" size={13} /> {Number(c.duration_hours)} giờ</Text> : null}
                              <Text style={styles.metaText}><FontAwesome name="star" size={12} color="#F5B400" /> {Number(c.rating || 0).toFixed(1)}</Text>
                            </View>
                            <View style={styles.courseFooter}>
                              <Text style={styles.price}>{formatVND(c.price)}</Text>
                              <Text style={styles.students}>{formatCompact(c.total_enrollments)} học viên</Text>
                            </View>
                          </View>
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                ) : <Text style={styles.empty}>Chưa có khóa học phù hợp.</Text>}

                <TouchableOpacity style={[styles.btn, styles.btnOutline]} onPress={() => router.push('/courses')}>
                  <Text style={[styles.btnText, { color: C.red }]}>Xem toàn bộ thư viện khóa học</Text>
                  <Ionicons name="arrow-forward" size={18} color={C.red} />
                </TouchableOpacity>
              </View>
            </View>
          </>
        )}

        {/* Thông tin pháp lý / Đơn vị bảo trợ / Đối tác */}
        <View style={styles.section}>
          <View style={styles.inner}>
            <SectionHeading title="Thông tin pháp lý" />
            <View style={styles.grid}>
              {LEGAL.map((l) => (
                <View key={l.name} style={[styles.cell, { width: columns >= 3 ? '33.33%' : '100%' }]}>
                  <View style={styles.legalCard}>
                    <Image source={l.image} style={styles.legalImage} resizeMode="contain" accessibilityLabel={l.name} />
                  </View>
                </View>
              ))}
            </View>

            <LogoGrid title="Đơn vị bảo trợ" logos={SPONSORS} wide={columns >= 3} />
            <LogoGrid title="Đối tác" logos={PARTNERS} wide={columns >= 3} />
          </View>
        </View>

        {/* To Contact */}
        <View style={styles.contact} onLayout={track('contact')}>
          <View style={[styles.inner, styles.contactInner, isWide && { flexDirection: 'row', alignItems: 'center' }]}>
            <View style={[{ gap: 12 }, isWide && { flex: 1 }]}>
              <Text style={styles.contactTitle}>To Contact</Text>
              <Text style={styles.contactSub}>Liên hệ VIAN Academy để được tư vấn lộ trình học phù hợp.</Text>
              <TouchableOpacity style={[styles.btn, { backgroundColor: C.red, marginTop: 8 }]} onPress={() => consult()}>
                <Text style={styles.btnText}>ĐĂNG KÍ NHẬN TƯ VẤN</Text>
              </TouchableOpacity>
            </View>
            <View style={[{ gap: 14, marginTop: isWide ? 0 : 28 }, isWide && { flex: 1 }]}>
              <ContactRow icon="call-outline" text={`VN: ${CONTACT.phoneVN}`} onPress={() => Linking.openURL(`tel:${CONTACT.phoneVN.replace(/-/g, '')}`)} />
              <ContactRow icon="call-outline" text={`KR: ${CONTACT.phoneKR}`} onPress={() => Linking.openURL(`tel:${CONTACT.phoneKR.replace(/-/g, '')}`)} />
              <ContactRow icon="mail-outline" text={CONTACT.email} onPress={() => Linking.openURL(`mailto:${CONTACT.email}`)} />
              <ContactRow icon="globe-outline" text="viansolution.com" onPress={() => Linking.openURL(CONTACT.website)} />
              <ContactRow icon="location-outline" text={`Kr: ${CONTACT.addressKR}`} />
              <ContactRow icon="location-outline" text={`Vn: ${CONTACT.addressVN}`} />
            </View>
          </View>
        </View>

        <Footer />
      </ScrollView>
    </View>
  );
}

function SectionHeading({ title, text }: { title: string; text?: string }) {
  return (
    <View style={styles.heading}>
      <Text style={styles.sectionTitle} accessibilityRole="header">{title}</Text>
      <View style={styles.headingBar} />
      {text ? <Text style={styles.sectionText}>{text}</Text> : null}
    </View>
  );
}

function Stat({ icon, value, label }: { icon: IconName; value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Ionicons name={icon} size={26} color={C.red} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function MiniStat({ icon, value, color = C.gray }: { icon: React.ComponentProps<typeof FontAwesome>['name']; value: string; color?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <FontAwesome name={icon} size={13} color={color} />
      <Text style={{ fontSize: 13, fontWeight: '700', color: C.ink }}>{value}</Text>
    </View>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} style={[styles.chip, active && styles.chipActive]} accessibilityState={{ selected: active }}>
      <Text style={[styles.chipText, active && { color: '#FFF' }]}>{label}</Text>
    </TouchableOpacity>
  );
}

function InfoRow({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <Text style={styles.infoRow}>
      <Text style={{ fontWeight: '800', color: C.ink }}>{label}: </Text>
      <Text style={highlight ? { color: C.red, fontWeight: '800' } : undefined}>{value}</Text>
    </Text>
  );
}

function LogoGrid({ title, logos, wide }: { title: string; logos: Logo[]; wide: boolean }) {
  return (
    <View style={{ marginTop: 48 }}>
      <SectionHeading title={title} />
      <View style={styles.grid}>
        {logos.map((l) => (
          <View key={l.name} style={[styles.cell, { width: wide ? '33.33%' : '100%' }]}>
            <View style={styles.logoCard}>
              <Image source={l.image} style={styles.logoImage} resizeMode="contain" accessibilityLabel={l.name} />
              <Text style={styles.logoName}>{l.name}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

function ContactRow({ icon, text, onPress }: { icon: IconName; text: string; onPress?: () => void }) {
  const body = (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
      <Ionicons name={icon} size={22} color="#FFF" style={{ marginTop: 1 }} />
      <Text style={[styles.contactText, onPress && { textDecorationLine: 'underline' }]}>{text}</Text>
    </View>
  );
  return onPress ? <TouchableOpacity onPress={onPress} accessibilityRole="link">{body}</TouchableOpacity> : body;
}

const shadow = Platform.select({
  web: { boxShadow: '0 6px 20px rgba(34, 30, 30, 0.08)' } as object,
  default: { shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.08, shadowRadius: 10, elevation: 3 },
});

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFF' },
  inner: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },

  topStrip: { backgroundColor: C.red, paddingTop: Platform.OS === 'web' ? 0 : 36 },
  topStripInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 8, gap: 16 },
  topStripTitle: { color: '#FFF', fontWeight: '800', fontSize: 16 },
  topStripLinks: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  topStripLink: { color: '#FFF', fontSize: 13, fontWeight: '600' },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFF', borderRadius: 999, paddingHorizontal: 14, height: 36, flex: 1, maxWidth: 420 },
  searchInput: { flex: 1, fontSize: 14, color: C.ink, ...Platform.select({ web: { outlineStyle: 'none' } as object, default: {} }) },

  header: { backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: C.border, zIndex: 10 },
  headerInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, height: 68 },
  logo: { fontSize: 24, fontWeight: '900', color: C.red, letterSpacing: 1.2 },
  nav: { flexDirection: 'row', alignItems: 'center' },
  navItem: { paddingHorizontal: 12, paddingVertical: 8 },
  navText: { fontSize: 14, fontWeight: '800', color: C.ink, letterSpacing: 0.3 },
  consultBtn: { backgroundColor: C.red, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 6 },
  consultText: { color: '#FFF', fontWeight: '800', fontSize: 14 },
  mobileMenu: { borderTopWidth: 1, borderTopColor: C.border, paddingHorizontal: 20, paddingVertical: 6 },
  mobileMenuItem: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.light },

  hero: { width: '100%' },
  heroOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(20, 16, 16, 0.78)' },
  heroInner: { paddingHorizontal: 24, paddingTop: 72, paddingBottom: 96, alignItems: 'center', gap: 14 },
  heroKicker: { color: '#FFF', fontSize: 20, fontWeight: '600', textAlign: 'center', letterSpacing: 0.5 },
  heroTitle: { color: C.red, fontSize: 32, lineHeight: 40, fontWeight: '900', textAlign: 'center', ...Platform.select({ web: { textShadow: '0 2px 12px rgba(0,0,0,0.35)' } as object, default: {} }) },
  heroTagline: { color: C.light, fontSize: 22, fontWeight: '500', textAlign: 'center', marginTop: 4 },
  heroButtons: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 12 },
  heroLink: { color: 'rgba(255,255,255,0.8)', textDecorationLine: 'underline', fontSize: 15, marginTop: 8 },

  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 22, paddingVertical: 13, borderRadius: 8, alignSelf: 'flex-start' },
  btnGhost: { borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.7)' },
  btnOutline: { borderWidth: 1.5, borderColor: C.red, alignSelf: 'center', marginTop: 24 },
  btnText: { color: '#FFF', fontWeight: '800', fontSize: 15 },

  statsRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: -44, paddingHorizontal: 16 },
  stat: { flexGrow: 1, flexBasis: 150, margin: 8, backgroundColor: '#FFF', borderRadius: 12, padding: 18, alignItems: 'center', gap: 4, borderTopWidth: 4, borderTopColor: C.red, ...shadow },
  statValue: { fontSize: 28, fontWeight: '900', color: C.ink },
  statLabel: { fontSize: 13, color: C.gray },

  section: { paddingVertical: 64, paddingHorizontal: 20 },
  heading: { alignItems: 'center', marginBottom: 32 },
  sectionTitle: { fontSize: 34, fontWeight: '900', color: C.red, textAlign: 'center' },
  headingBar: { width: 64, height: 4, backgroundColor: C.red, borderRadius: 2, marginTop: 12 },
  sectionText: { fontSize: 16, color: C.gray, textAlign: 'center', marginTop: 14, maxWidth: 640, lineHeight: 24 },
  empty: { textAlign: 'center', color: C.gray, paddingVertical: 24 },

  bigHeading: { fontSize: 44, lineHeight: 50, fontWeight: '900', color: C.red },
  bigHeadingSub: { fontSize: 16, color: C.gray, lineHeight: 24, marginTop: 16 },
  programRow: { flexDirection: 'row', gap: 20, paddingVertical: 22, borderBottomWidth: 1, borderBottomColor: C.border },
  programNumber: { fontSize: 52, lineHeight: 60, fontWeight: '500', color: C.gray, width: 72 },
  programTitle: { fontSize: 18, fontWeight: '900', color: C.red, letterSpacing: 1.2 },
  programText: { fontSize: 15, color: '#3F3F46', lineHeight: 23, fontWeight: '500' },

  scheduleCard: { backgroundColor: '#FFF', borderRadius: 16, overflow: 'hidden', marginBottom: 24, ...shadow },
  scheduleImage: { backgroundColor: C.light, ...Platform.select({ web: { minHeight: 280 } as object, default: {} }) },

  catalogCard: { flex: 1, backgroundColor: '#FFF', borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: C.border, ...shadow },
  catalogHead: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.red, paddingHorizontal: 18, paddingVertical: 14 },
  catalogTitle: { color: '#FFF', fontWeight: '900', fontSize: 15, letterSpacing: 0.6, flexShrink: 1 },
  catalogRow: { paddingHorizontal: 18, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.border, gap: 4 },
  catalogLabel: { fontSize: 12, fontWeight: '800', color: C.red, letterSpacing: 0.4 },
  catalogValue: { fontSize: 14, color: '#3F3F46', lineHeight: 21 },
  catalogBtn: { marginTop: 'auto', paddingHorizontal: 18, paddingVertical: 14, borderTopWidth: 1, borderTopColor: C.border },
  goals: { marginTop: 28, backgroundColor: C.light, borderRadius: 16, padding: 24 },
  goalsTitle: { fontSize: 16, fontWeight: '900', color: C.red, letterSpacing: 0.8, marginBottom: 12, textAlign: 'center' },
  goalItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 8, paddingRight: 16 },
  goalText: { fontSize: 15, color: C.ink, lineHeight: 22, flexShrink: 1 },

  staffCard: { flex: 1, backgroundColor: '#FFF', borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: C.border, ...shadow },
  staffPhotoWrap: { backgroundColor: '#FBF7F4', borderBottomWidth: 4, borderBottomColor: C.red, alignItems: 'center', paddingTop: 16 },
  staffPhoto: { width: '100%', height: 280 },
  staffBody: { padding: 20, gap: 10 },
  staffName: { fontSize: 20, fontWeight: '900', color: C.darkRed },
  staffPoint: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  staffDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: C.red, marginTop: 8 },
  staffPointText: { fontSize: 14, color: '#3F3F46', lineHeight: 21, flexShrink: 1 },
  subHeading: { fontSize: 22, fontWeight: '900', color: C.ink, textAlign: 'center', marginTop: 40, marginBottom: 16 },
  scheduleBody: { flex: 1, padding: 28, gap: 10 },
  scheduleTitle: { fontSize: 34, lineHeight: 40, fontWeight: '900', color: '#000' },
  scheduleIntro: { fontSize: 16, fontWeight: '800', color: C.red },
  schedulePoint: { fontSize: 16, color: '#27272A', lineHeight: 24 },
  scheduleInfo: { marginTop: 8, paddingTop: 12, borderTopWidth: 1, borderTopColor: C.border, gap: 4 },
  infoRow: { fontSize: 15, color: '#3F3F46' },
  registerBtn: { backgroundColor: C.darkRed, alignSelf: 'flex-start', paddingHorizontal: 28, paddingVertical: 12, borderRadius: 6, marginTop: 10 },
  registerText: { color: '#FFF', fontWeight: '900', fontSize: 16, letterSpacing: 1 },

  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -8 },
  cell: { padding: 8 },

  instructorCard: { flex: 1, alignItems: 'center', backgroundColor: '#FFF', borderRadius: 16, borderWidth: 1, borderColor: C.border, padding: 22, gap: 6, ...shadow },
  avatarRing: { padding: 4, borderRadius: 60, borderWidth: 3, borderColor: C.red },
  instructorName: { fontSize: 18, fontWeight: '900', color: C.ink, marginTop: 8, textAlign: 'center' },
  instructorDegree: { fontSize: 13, color: C.red, fontWeight: '700', textAlign: 'center' },
  instructorExp: { fontSize: 12, color: C.gray },
  instructorBio: { fontSize: 13, color: '#52525B', textAlign: 'center', lineHeight: 19, marginTop: 4 },
  instructorStats: { flexDirection: 'row', gap: 16, marginTop: 8, paddingTop: 10, borderTopWidth: 1, borderTopColor: C.border, alignSelf: 'stretch', justifyContent: 'center' },
  linkBtn: { marginTop: 'auto', paddingTop: 10 },
  linkBtnText: { color: C.red, fontWeight: '800', fontSize: 14 },

  chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginBottom: 20 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: '#FFF', borderWidth: 1, borderColor: C.border },
  chipActive: { backgroundColor: C.red, borderColor: C.red },
  chipText: { fontSize: 13, fontWeight: '700', color: C.ink },

  courseCard: { flex: 1, backgroundColor: '#FFF', borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: C.border, ...shadow },
  courseImage: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#EEE' },
  levelBadge: { position: 'absolute', top: 10, left: 10, backgroundColor: C.red, color: '#FFF', fontSize: 11, fontWeight: '800', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4, overflow: 'hidden' },
  courseBody: { padding: 14, gap: 6, flex: 1 },
  courseCategory: { fontSize: 11, fontWeight: '800', color: C.red, letterSpacing: 0.8 },
  courseTitle: { fontSize: 16, fontWeight: '800', color: C.ink, minHeight: 42 },
  courseDesc: { fontSize: 13, color: C.gray, lineHeight: 18 },
  courseInstructor: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
  courseInstructorName: { fontSize: 13, color: '#3F3F46', flexShrink: 1 },
  courseMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  metaText: { fontSize: 12, color: C.gray },
  courseFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: 8, borderTopWidth: 1, borderTopColor: C.border },
  price: { fontSize: 17, fontWeight: '900', color: C.red },
  students: { fontSize: 12, color: C.gray },

  legalCard: { borderRadius: 14, borderWidth: 1, borderColor: C.border, backgroundColor: '#FFF', padding: 10, ...shadow },
  legalImage: { width: '100%', aspectRatio: 360 / 438 },
  logoCard: { alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24, borderRadius: 14, borderWidth: 1, borderColor: C.border, backgroundColor: '#FFF', minHeight: 200 },
  logoImage: { width: '80%', height: 100 },
  logoName: { fontSize: 15, fontWeight: '700', color: C.ink, textAlign: 'center' },

  contact: { backgroundColor: C.ink },
  contactInner: { paddingHorizontal: 24, paddingVertical: 64, gap: 32 },
  contactTitle: { fontSize: 46, fontWeight: '900', color: '#FFF' },
  contactSub: { fontSize: 16, color: 'rgba(255,255,255,0.75)', lineHeight: 24 },
  contactText: { fontSize: 16, color: '#FFF', lineHeight: 24, flexShrink: 1 },
});
