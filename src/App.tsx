/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useScroll, useTransform } from 'motion/react';
import { 
  Menu, X, MapPin, Phone, Mail, Instagram, Facebook, Twitter, 
  Waves, Utensils, Calendar, Users, ChevronRight, Star, ArrowRight,
  Droplets, Sparkles, Anchor, Compass, Plane, ShieldCheck, 
  Coffee, Wine, Clock, Heart, Search, Edit, Plus, Trash2, LogIn, LogOut, User as UserIcon
} from 'lucide-react';

import { 
  auth, db, googleProvider, checkIsAdmin 
} from './lib/firebase';
import { 
  signInWithPopup, signOut, onAuthStateChanged, User 
} from 'firebase/auth';
import { 
  collection, query, orderBy, onSnapshot, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, setDoc 
} from 'firebase/firestore';

// --- Dữ liệu hệ thống & Đa ngôn ngữ ---

const TRANSLATIONS: Record<string, any> = {
  vi: {
    nav: {
      rooms: 'Phòng Nghỉ',
      experience: 'Trải Nghiệm',
      blog: 'Blog',
      offers: 'Ưu Đãi',
      gallery: 'Thư Viện',
    },
    hero: {
      discovery: 'KHÁM PHÁ CÁC BIỆT THỰ',
      video: 'VIDEO TRẢI NGHIỆM',
      exploreMore: 'Khám phá thêm',
    },
    booking: 'ĐẶT PHÒNG',
    bookingNow: 'ĐẶT PHÒNG NGAY',
    quickSearch: {
      checkIn: 'Ngày Đến',
      checkOut: 'Ngày Đi',
      guests: 'Khách Hàng',
      check: 'KIỂM TRA',
    },
    contact: {
      title: 'LIÊN HỆ & ĐẶT LỊCH',
      subtitleLine1: 'Khởi Đầu',
      subtitleLine2: 'Kỳ Nghỉ Trong Mơ',
      desc: 'Hãy để lại lời nhắn, đội ngũ quản gia của Azure Pearl sẽ phản hồi bạn trong vòng 24 giờ để cá nhân hóa hành trình của bạn.',
      formTitle: 'Gửi yêu cầu tư vấn',
      name: 'Họ và Tên',
      phone: 'Số điện thoại',
      message: 'Lời nhắn của bạn',
      submit: 'GỬI YÊU CẦU LIÊN HỆ',
      sending: 'ĐANG GỬI...',
      success: 'Cảm ơn bạn! Yêu cầu đã được gửi thành công.',
    },
    admin: {
      login: 'Quản trị viên',
      inbox: 'Hòm thư yêu cầu',
      logout: 'Đăng xuất',
    }
  },
  en: {
    nav: {
      rooms: 'Accommodations',
      experience: 'Experiences',
      blog: 'Journal',
      offers: 'Special Offers',
      gallery: 'Gallery',
    },
    hero: {
      discovery: 'EXPLORE VILLAS',
      video: 'EXPERIENCE VIDEO',
      exploreMore: 'Discover more',
    },
    booking: 'BOOK NOW',
    bookingNow: 'BOOK NOW',
    quickSearch: {
      checkIn: 'Check-In',
      checkOut: 'Check-Out',
      guests: 'Guests',
      check: 'AVAILABILITY',
    },
    contact: {
      title: 'CONTACT & RESERVATIONS',
      subtitleLine1: 'Begin Your',
      subtitleLine2: 'Dream Vacation',
      desc: 'Leave a message, our Azure Pearl concierge team will respond within 24 hours to personalize your journey.',
      formTitle: 'Request a Consultation',
      name: 'Full Name',
      phone: 'Phone Number',
      message: 'Your Message',
      submit: 'SEND INQUIRY',
      sending: 'SENDING...',
      success: 'Thank you! Your request has been sent successfully.',
    },
    admin: {
      login: 'Admin Access',
      inbox: 'Inquiry Inbox',
      logout: 'Logout',
    }
  }
};

const LanguageContext = React.createContext<{
  lang: 'vi' | 'en';
  setLang: (l: 'vi' | 'en') => void;
  t: (path: string) => any;
}>({
  lang: 'vi',
  setLang: () => {},
  t: () => '',
});

const NAVIGATION = (t: any) => [
  { name: t('nav.rooms'), href: '#accommodations' },
  { name: t('nav.experience'), href: '#experience' },
  { name: t('nav.blog'), href: '#blog' },
  { name: t('nav.offers'), href: '#offers' },
  { name: t('nav.gallery'), href: '#gallery' },
];

const ADMIN_EMAIL = "trantrungthanh.digital2021@gmail.com";

const DEFAULT_HERO = {
  subtitle: 'BIỂU TƯỢNG NGHỈ DƯỠNG THƯỢNG LƯU',
  titleLine1: 'Tuyệt Tác',
  titleLine2: 'Giữa Đại Dương',
  videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-aerial-view-of-a-beautiful-island-resort-and-beach-4235-large.mp4',
  buttonText: 'KHÁM PHÁ CÁC BIỆT THỰ'
};

const ROOM_COLLECTION = [
  {
    id: 1,
    category: 'Biệt Thự Biển',
    title: 'Azure Royal Villa',
    desc: 'Diện tích 450m² với hồ bơi vô cực riêng biệt, view trực diện hoàng hôn trên biển.',
    price: '28.500.000',
    img: 'https://picsum.photos/seed/luxury-villa-1/1200/800',
    features: ['Quản gia riêng 24/7', 'Hồ bơi vô cực', 'Lối đi biển riêng']
  },
  {
    id: 2,
    category: 'Suite Cao Cấp',
    title: 'Horizon Ocean Suite',
    desc: 'Thiết kế mở hiện đại, ban công panorama ôm trọn vịnh ngọc.',
    price: '15.200.000',
    img: 'https://picsum.photos/seed/luxury-suite-1/1200/800',
    features: ['Bồn tắm đồng cổ điển', 'Smart Home', 'Trà chiều tại phòng']
  },
  {
    id: 3,
    category: 'Bungalow Mặt Nước',
    title: 'Crystal Overwater Bungalow',
    desc: 'Trải nghiệm ngủ trên đại dương với sàn kính trong suốt nhìn thẳng xuống rặng san hô.',
    price: '22.800.000',
    img: 'https://picsum.photos/seed/overwater-2/1200/800',
    features: ['Sàn kính quan sát', 'Võng giữa trời', 'Thang xuống biển']
  }
];

const OFFERS = [
  {
    id: 1,
    tag: 'Mùa Hè Rực Rỡ',
    title: 'Kỳ Nghỉ Thiên Đường',
    desc: 'Giảm 25% khi đặt từ 3 đêm, tặng kèm vé máy bay khứ hồi nội địa.',
    img: 'https://picsum.photos/seed/offer-1/600/800'
  },
  {
    id: 2,
    tag: 'Trị Liệu',
    title: 'Wellness Journey',
    desc: 'Gói nghỉ dưỡng kết hợp 90 phút Spa trị liệu mỗi ngày cho 2 khách.',
    img: 'https://picsum.photos/seed/offer-2/600/800'
  }
];

const EXPERIENCES = [
  { title: 'Signature Spa', icon: <Sparkles />, subtitle: 'Trị liệu tâm hồn', desc: 'Sử dụng thảo dược quý hiếm và đá nóng đại dương.' },
  { title: 'Private Yacht', icon: <Anchor />, subtitle: 'Hải trình riêng tư', desc: 'Du ngoạn vịnh ngọc trên du thuyền Azimut sang trọng.' },
  { title: 'Fine Dining', icon: <Wine />, subtitle: 'Ẩm thực tinh hoa', desc: 'Kế thừa tinh túy từ đầu bếp 2 sao Michelin.' },
  { title: 'Heritage Tour', icon: <Compass />, subtitle: 'Khám phá văn hóa', desc: 'Tìm hiểu nhịp sống bản địa và các làng nghề cổ.' },
];

const REVIEWS = [
  {
    name: 'Phan Hoàng Nam',
    city: 'Hà Nội',
    quote: 'Azure Pearl không chỉ là một resort, đó là một trải nghiệm sống đẳng cấp. Dịch vụ quản gia riêng vô cùng tinh tế.',
    avatar: 'https://i.pravatar.cc/150?u=nam'
  },
  {
    name: 'Nguyễn Thảo Chi',
    city: 'TP. Hồ Chí Minh',
    quote: 'Phòng Overwater Bungalow thực sự khiến tôi choáng ngợp. Cảm giác thức dậy giữa đại dương là thứ xa xỉ nhất.',
    avatar: 'https://i.pravatar.cc/150?u=chi'
  }
];

// --- Blog Types ---

interface BlogPost {
  id?: string;
  title: string;
  content: string;
  category: string;
  featuredImageUrl: string;
  publishDate: any; // Firestore Timestamp
  authorId: string;
}

// --- Các thành phần giao diện ---

const EditableSection = ({ 
  id, 
  title, 
  isAdmin, 
  onEdit, 
  children,
  className = ""
}: { 
  id: string, 
  title: string, 
  isAdmin: boolean, 
  onEdit: () => void, 
  children: React.ReactNode,
  className?: string
}) => {
  return (
    <div className={`relative group/section ${className}`} id={id}>
      {isAdmin && (
        <div className="absolute top-4 right-4 z-30 opacity-0 group-hover/section:opacity-100 transition-opacity">
          <button 
            onClick={onEdit}
            className="flex items-center gap-2 px-4 py-2 bg-pearl-gold text-white text-[10px] font-bold uppercase tracking-widest shadow-xl hover:bg-pearl-black transition-colors"
          >
            <Edit size={12} /> CHỈNH SỬA {title}
          </button>
        </div>
      )}
      {children}
    </div>
  );
};

const BlogSection = ({ isAdmin }: { isAdmin: boolean }) => {
  const [blogs, setBlogs] = useState<BlogPost[]>([]);
  const [selectedBlog, setSelectedBlog] = useState<BlogPost | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState<Partial<BlogPost>>({});

  useEffect(() => {
    const q = query(collection(db, 'blogs'), orderBy('publishDate', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const blogList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as BlogPost));
      setBlogs(blogList);
    });
    return () => unsubscribe();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;

    try {
      const data = {
        ...editData,
        authorId: auth.currentUser.uid,
        updatedAt: serverTimestamp(),
      };

      if (editData.id) {
        await updateDoc(doc(db, 'blogs', editData.id), data);
      } else {
        await addDoc(collection(db, 'blogs'), {
          ...data,
          createdAt: serverTimestamp(),
          publishDate: serverTimestamp(), // Default to now if not set
        });
      }
      setIsEditing(false);
      setEditData({});
    } catch (error) {
      console.error("Error saving blog:", error);
      alert("Lỗi khi lưu bài viết. Vui lòng kiểm tra quyền truy cập.");
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("Bạn có chắc chắn muốn xóa bài viết này?")) {
      await deleteDoc(doc(db, 'blogs', id));
    }
  };

  return (
    <section id="blog" className="py-32 md:py-48 bg-white overflow-hidden">
      <div className="max-w-[1400px] mx-auto px-8">
        <div className="flex flex-col md:flex-row justify-between items-end mb-24 gap-12">
          <div>
            <span className="text-pearl-gold text-[10px] uppercase tracking-[0.5em] font-bold block mb-6">NHẬT KÝ ĐẢO NGỌC</span>
            <h2 className="text-5xl md:text-7xl font-serif leading-tight text-pearl-azure tracking-tight">Blog & <span className="italic font-light">Tin Tức</span></h2>
          </div>
          {isAdmin && (
            <button 
              onClick={() => { setEditData({}); setIsEditing(true); }}
              className="flex items-center gap-3 px-8 py-4 bg-pearl-black text-white text-[10px] font-bold uppercase tracking-widest hover:bg-pearl-gold transition-all"
            >
              <Plus size={14} /> THÊM BÀI VIẾT
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12">
          {blogs.length === 0 ? (
            <div className="col-span-full py-20 text-center border border-dashed border-pearl-sand text-pearl-azure/40 font-light italic">
              Chưa có bài viết nào được xuất bản.
            </div>
          ) : (
            blogs.map((blog) => (
              <motion.div 
                key={blog.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                className="group cursor-pointer"
              >
                <div 
                  className="relative aspect-[16/10] overflow-hidden mb-8 luxury-mask"
                  onClick={() => setSelectedBlog(blog)}
                >
                  <img 
                    src={blog.featuredImageUrl} 
                    alt={blog.title} 
                    className="w-full h-full object-cover transition-transform duration-[1.5s] group-hover:scale-105" 
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute top-4 left-4 bg-white/90 backdrop-blur px-3 py-1 text-[8px] font-bold uppercase tracking-widest text-pearl-azure">
                    {blog.category}
                  </div>
                </div>
                <div onClick={() => setSelectedBlog(blog)}>
                  <div className="text-[9px] text-pearl-gold font-bold uppercase tracking-widest mb-3">
                    {blog.publishDate?.toDate ? blog.publishDate.toDate().toLocaleDateString('vi-VN') : 'Mới cập nhật'}
                  </div>
                  <h3 className="text-2xl font-serif italic mb-4 text-pearl-azure group-hover:text-pearl-gold transition-colors">{blog.title}</h3>
                  <p className="text-pearl-azure/60 text-sm font-light leading-relaxed mb-6 line-clamp-2">
                    {blog.content}
                  </p>
                </div>
                
                {isAdmin && (
                  <div className="flex gap-4 pt-4 border-t border-pearl-sand">
                    <button onClick={() => { setEditData(blog); setIsEditing(true); }} className="text-pearl-azure/40 hover:text-pearl-gold transition-colors">
                      <Edit size={14} />
                    </button>
                    <button onClick={() => blog.id && handleDelete(blog.id)} className="text-pearl-azure/40 hover:text-red-500 transition-colors">
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </motion.div>
            ))
          )}
        </div>
      </div>

      {/* Blog Detail Modal */}
      <AnimatePresence>
        {selectedBlog && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 md:p-12">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setSelectedBlog(null)}
              className="absolute inset-0 bg-pearl-black/90 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-4xl max-h-[90vh] bg-white overflow-y-auto no-scrollbar shadow-2xl"
            >
              <button 
                onClick={() => setSelectedBlog(null)}
                className="absolute top-6 right-6 p-2 bg-white/80 hover:bg-white rounded-full z-10 transition-colors"
              >
                <X size={20} className="text-pearl-black" />
              </button>
              <div className="aspect-video w-full">
                <img src={selectedBlog.featuredImageUrl} alt={selectedBlog.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              </div>
              <div className="p-8 md:p-16">
                <div className="flex items-center gap-4 mb-8">
                  <span className="text-pearl-gold text-[10px] font-bold uppercase tracking-[0.3em]">{selectedBlog.category}</span>
                  <span className="w-1 h-1 bg-pearl-sand rounded-full" />
                  <span className="text-pearl-black/40 text-[10px] uppercase tracking-widest">
                    {selectedBlog.publishDate?.toDate().toLocaleDateString('vi-VN')}
                  </span>
                </div>
                <h2 className="text-4xl md:text-6xl font-serif italic mb-10 text-pearl-azure leading-tight">{selectedBlog.title}</h2>
                <div className="prose prose-sm md:prose-base max-w-none text-pearl-azure/70 font-light leading-relaxed whitespace-pre-line">
                  {selectedBlog.content}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Modal */}
      <AnimatePresence>
        {isEditing && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 bg-pearl-black/95"
            />
            <motion.form 
              onSubmit={handleSave}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 30 }}
              className="relative w-full max-w-2xl bg-white p-8 md:p-12 shadow-2xl overflow-y-auto max-h-[90vh] no-scrollbar"
            >
              <div className="flex justify-between items-center mb-10 border-b border-pearl-sand pb-6">
                 <h3 className="text-2xl font-serif italic text-pearl-azure">
                   {editData.id ? 'Chỉnh sửa bài viết' : 'Thêm bài viết mới'}
                 </h3>
                 <button type="button" onClick={() => setIsEditing(false)} className="text-pearl-black/40 hover:text-pearl-black"><X size={24} /></button>
              </div>
              
              <div className="space-y-8">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-bold text-pearl-azure/40 tracking-widest">Tiêu đề bài viết</label>
                  <input 
                    required
                    type="text" 
                    value={editData.title || ''}
                    onChange={e => setEditData({ ...editData, title: e.target.value })}
                    className="w-full border-b border-pearl-sand py-2 focus:outline-none focus:border-pearl-gold font-serif italic text-lg"
                    placeholder="VD: Bí quyết thư giãn tại Azure Spa..."
                  />
                </div>

                <div className="grid grid-cols-2 gap-8">
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase font-bold text-pearl-azure/40 tracking-widest">Danh mục</label>
                    <select 
                      required
                      value={editData.category || ''}
                      onChange={e => setEditData({ ...editData, category: e.target.value })}
                      className="w-full border-b border-pearl-sand py-2 focus:outline-none focus:border-pearl-gold font-serif italic text-lg bg-transparent"
                    >
                      <option value="">Chọn danh mục</option>
                      <option value="Trải nghiệm">Trải nghiệm</option>
                      <option value="Ẩm thực">Ẩm thực</option>
                      <option value="Sự kiện">Sự kiện</option>
                      <option value="Cẩm nang du lịch">Cẩm nang du lịch</option>
                      <option value="Thông cáo">Thông cáo</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase font-bold text-pearl-azure/40 tracking-widest">URL Hình ảnh</label>
                    <input 
                      required
                      type="url" 
                      value={editData.featuredImageUrl || ''}
                      onChange={e => setEditData({ ...editData, featuredImageUrl: e.target.value })}
                      className="w-full border-b border-pearl-sand py-2 focus:outline-none focus:border-pearl-gold font-sans text-xs"
                      placeholder="https://..."
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-bold text-pearl-azure/40 tracking-widest">Nội dung bài viết</label>
                  <textarea 
                    required
                    rows={8}
                    value={editData.content || ''}
                    onChange={e => setEditData({ ...editData, content: e.target.value })}
                    className="w-full border border-pearl-sand p-4 focus:outline-none focus:border-pearl-gold font-light leading-relaxed text-sm bg-pearl-cream/30"
                    placeholder="Viết nội dung bài viết tại đây..."
                  />
                </div>

                <button 
                  type="submit"
                  className="w-full py-5 bg-pearl-black text-white font-bold uppercase tracking-widest text-[11px] hover:bg-pearl-gold transition-all"
                >
                  {editData.id ? 'CẬP NHẬT BÀI VIẾT' : 'XUẤT BẢN BÀI VIẾT'}
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
};

const Navbar = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const { lang, setLang, t } = React.useContext(LanguageContext);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 80);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navItems = NAVIGATION(t);

  return (
    <nav className={`fixed top-0 left-0 w-full z-50 transition-all duration-700 ${isScrolled ? 'glass-nav py-4 shadow-sm' : 'py-10'}`}>
      <div className="max-w-[1400px] mx-auto px-8 flex justify-between items-center text-pearl-black">
        <div className="flex items-center gap-12">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className={`text-2xl font-serif tracking-[0.3em] font-bold ${isScrolled ? 'text-pearl-black' : 'text-white'}`}
          >
            AZURE <span className="font-light italic">PEARL</span>
          </motion.div>
          
          <div className="hidden lg:flex items-center gap-8">
            {navItems.map((item) => (
              <a 
                key={item.name} 
                href={item.href} 
                className={`text-[10px] uppercase font-display tracking-[0.2em] font-medium transition-colors hover:text-pearl-gold ${isScrolled ? 'text-pearl-black' : 'text-white/80'}`}
              >
                {item.name}
              </a>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="hidden sm:flex items-center gap-3">
             <button 
               onClick={() => setLang('vi')}
               className={`text-[10px] font-bold uppercase tracking-widest transition-colors hover:text-pearl-gold ${lang === 'vi' ? 'text-pearl-gold' : (isScrolled ? 'text-pearl-black opacity-40' : 'text-white/40')} hover:opacity-100`}
             >
                VN
             </button>
             <div className="w-1.5 h-1.5 bg-pearl-gold rounded-full opacity-50" />
             <button 
               onClick={() => setLang('en')}
               className={`text-[10px] font-bold uppercase tracking-widest transition-colors hover:text-pearl-gold ${lang === 'en' ? 'text-pearl-gold' : (isScrolled ? 'text-pearl-black opacity-40' : 'text-white/40')} hover:opacity-100`}
             >
                EN
             </button>
          </div>
          <a 
            href="#contact"
            className={`px-8 py-4 text-[10px] font-bold uppercase tracking-[0.2em] transition-all duration-500 shadow-lg hover:shadow-pearl-gold/20 ${isScrolled ? 'bg-pearl-black text-white hover:bg-pearl-gold' : 'bg-white text-pearl-black hover:bg-pearl-gold hover:text-white'}`}
          >
            {t('booking')}
          </a>
          <button onClick={() => setMobileMenu(!mobileMenu)} className="lg:hidden text-current">
            {mobileMenu ? <X className={isScrolled ? 'text-pearl-black' : 'text-white'} /> : <Menu className={isScrolled ? 'text-pearl-black' : 'text-white'} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileMenu && (
          <motion.div 
            initial={{ opacity: 0, scale: 1.1 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-pearl-black z-[60] flex flex-col items-center justify-center space-y-10"
          >
            <button onClick={() => setMobileMenu(false)} className="absolute top-10 right-10 text-white"><X size={32} /></button>
            {navItems.map((item) => (
              <a key={item.name} href={item.href} onClick={() => setMobileMenu(false)} className="text-4xl font-serif italic text-white hover:text-pearl-gold transition-colors">{item.name}</a>
            ))}
            <a href="#contact" onClick={() => setMobileMenu(false)} className="px-10 py-4 bg-pearl-gold text-pearl-black font-bold uppercase tracking-widest text-xs">{t('bookingNow')}</a>
            <div className="flex items-center gap-6 text-white pt-4">
               <span onClick={() => setLang('vi')} className={`font-bold text-xs cursor-pointer ${lang === 'vi' ? 'text-pearl-gold' : 'text-white/40'}`}>VN</span>
               <div className="w-1.5 h-1.5 bg-pearl-gold rounded-full opacity-30" />
               <span onClick={() => setLang('en')} className={`font-bold text-xs cursor-pointer ${lang === 'en' ? 'text-pearl-gold' : 'text-white/40'}`}>EN</span>
            </div>
            <div className="flex gap-8 pt-10">
               <Instagram className="text-white/40" />
               <Facebook className="text-white/40" />
               <Twitter className="text-white/40" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

const Hero = ({ data }: { data: any }) => {
  const content = data || DEFAULT_HERO;
  const { t } = React.useContext(LanguageContext);
  
  return (
    <section className="relative h-screen flex items-center justify-center overflow-hidden">
      <div className="absolute inset-0">
        <video 
          key={content.videoUrl}
          autoPlay 
          muted 
          loop 
          playsInline
          className="w-full h-full object-cover scale-105 brightness-75 transition-transform duration-[10s]"
        >
          <source src={content.videoUrl} type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-gradient-to-b from-pearl-black/40 via-transparent to-pearl-black/60" />
      </div>

      <div className="relative z-10 text-center px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1 }}
        >
          <span className="text-white text-[11px] uppercase tracking-[0.6em] font-display font-medium mb-8 block opacity-80">{content.subtitle}</span>
          <h1 className="text-white font-serif text-6xl md:text-9xl font-light mb-12 tracking-tighter leading-[0.9]">
            {content.titleLine1} <br /> <span className="italic font-normal text-gold-gradient">{content.titleLine2}</span>
          </h1>
          <div className="flex flex-col md:flex-row items-center justify-center gap-6">
            <a href="#accommodations" className="px-12 py-5 bg-white text-pearl-black font-bold uppercase tracking-widest text-[10px] hover:bg-pearl-gold hover:text-white transition-all flex items-center justify-center">{t('hero.discovery')}</a>
            <button className="px-12 py-5 border border-white/30 text-white font-bold uppercase tracking-widest text-[10px] hover:border-white transition-all backdrop-blur-sm">{t('hero.video')}</button>
          </div>
        </motion.div>
      </div>

      <div className="absolute bottom-12 left-1/2 -translate-x-1/2 hidden md:block">
        <div className="flex flex-col items-center gap-4">
           <span className="text-white/40 text-[9px] uppercase tracking-widest">{t('hero.exploreMore')}</span>
           <div className="w-px h-16 bg-gradient-to-b from-white/0 via-white/50 to-white/0 animate-pulse" />
        </div>
      </div>
    </section>
  );
};

const QuickSearch = () => {
  const { t } = React.useContext(LanguageContext);
  return (
    <div className="relative z-20 max-w-7xl mx-auto px-6 -mt-20">
      <div className="bg-white p-8 md:p-12 shadow-2xl flex flex-col md:flex-row items-stretch border border-pearl-sand">
        <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-10">
          <div className="space-y-3">
             <label className="text-[10px] uppercase font-bold text-pearl-azure/40 flex items-center gap-2 text-current"><Calendar size={12} /> {t('quickSearch.checkIn')}</label>
             <input type="text" placeholder="24/05/2026" className="w-full font-serif italic text-lg focus:outline-none placeholder:text-pearl-black" />
          </div>
          <div className="space-y-3 border-black/5 md:border-l md:pl-10 text-current">
             <label className="text-[10px] uppercase font-bold text-pearl-azure/40 flex items-center gap-2"><Calendar size={12} /> {t('quickSearch.checkOut')}</label>
             <input type="text" placeholder="30/05/2026" className="w-full font-serif italic text-lg focus:outline-none placeholder:text-pearl-black" />
          </div>
          <div className="space-y-3 border-black/5 md:border-l md:pl-10 text-current">
             <label className="text-[10px] uppercase font-bold text-pearl-azure/40 flex items-center gap-2"><Users size={12} /> {t('quickSearch.guests')}</label>
             <select className="w-full font-serif italic text-lg focus:outline-none bg-transparent appearance-none">
                <option>02 Adults, 01 Child</option>
                <option>02 Adults</option>
                <option>Family (4 members)</option>
             </select>
          </div>
        </div>
        <button className="mt-8 md:mt-0 md:ml-12 px-14 bg-pearl-black text-white font-bold uppercase tracking-[0.2em] text-[10px] hover:bg-pearl-gold transition-colors flex items-center justify-center gap-3">
          {t('quickSearch.check')} <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
};

const Accommodations = ({ data, isAdmin, onEdit, onAdd, onDelete }: { data: any[], isAdmin: boolean, onEdit: (room: any) => void, onAdd: () => void, onDelete: (id: string) => void }) => {
  const rooms = data.length > 0 ? data : ROOM_COLLECTION;

  return (
    <section id="accommodations" className="py-32 md:py-48 bg-pearl-cream overflow-hidden">
      <div className="max-w-[1400px] mx-auto px-8">
        <div className="flex flex-col lg:flex-row justify-between items-start mb-24 gap-12">
          <div className="max-w-2xl">
            <span className="text-pearl-gold text-[10px] uppercase tracking-[0.5em] font-bold block mb-6">BỘ SƯU TẬP PHÒNG NGHỈ</span>
            <h2 className="text-5xl md:text-8xl font-serif leading-[1.1] text-pearl-azure tracking-tight">Không Gian Sống <br/> <span className="italic font-light">Đậm Chất Nghệ Thuật</span></h2>
          </div>
          <div className="flex flex-col items-end gap-6">
            <p className="text-pearl-azure/60 font-light text-lg max-w-sm pt-8 border-t border-pearl-sand">
              Tại Azure Pearl, mỗi biệt thự là một tác phẩm điêu khắc kiến trúc, tôn vinh vẻ đẹp thuần khiết của thiên nhiên bản địa.
            </p>
            {isAdmin && (
              <button 
                onClick={onAdd}
                className="flex items-center gap-2 px-6 py-3 bg-pearl-black text-white text-[10px] font-bold uppercase tracking-widest hover:bg-pearl-gold transition-colors"
              >
                <Plus size={14} /> THÊM PHÒNG MỚI
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          {rooms.map((room, idx) => (
            <motion.div 
              key={room.id || idx}
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.2 }}
              className="group"
            >
              <div className="relative aspect-[3/4] overflow-hidden mb-10 luxury-mask">
                <img src={room.img} alt={room.title} className="w-full h-full object-cover transition-transform duration-[1.5s] group-hover:scale-110" referrerPolicy="no-referrer" />
                <div className="absolute inset-0 bg-pearl-black/20 group-hover:bg-pearl-black/0 transition-colors" />
                <div className="absolute top-6 left-6 px-4 py-2 bg-white/90 backdrop-blur text-[9px] font-bold uppercase tracking-widest">{room.category}</div>
                
                {isAdmin && room.id && (
                  <div className="absolute top-6 right-6 flex gap-2">
                    <button onClick={() => onEdit(room)} className="p-2 bg-white/90 hover:bg-pearl-gold hover:text-white transition-colors rounded-full text-pearl-black"><Edit size={12} /></button>
                    <button onClick={() => onDelete(room.id)} className="p-2 bg-white/90 hover:bg-red-500 hover:text-white transition-colors rounded-full text-pearl-black"><Trash2 size={12} /></button>
                  </div>
                )}
              </div>
              <h3 className="text-3xl font-serif italic mb-4 text-pearl-azure">{room.title}</h3>
              <p className="text-pearl-azure/60 text-sm font-light leading-relaxed mb-6 h-12 overflow-hidden">{room.desc}</p>
              <div className="flex items-center justify-between pt-6 border-t border-pearl-sand text-current">
                 <div className="text-xl font-serif text-pearl-gold">{room.price} <span className="text-[10px] text-pearl-black/40 uppercase font-sans tracking-widest ml-1">VNĐ / ĐÊM</span></div>
                 <button className="w-10 h-10 rounded-full border border-pearl-sand flex items-center justify-center group-hover:bg-pearl-black group-hover:text-white transition-all text-current">
                    <ChevronRight size={18} />
                 </button>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

const Experience = () => {
  return (
    <section id="experience" className="py-32 md:py-56 bg-pearl-azure text-white relative">
      <div className="absolute inset-0 z-0 opacity-10">
         <img src="https://picsum.photos/seed/texture-ocean/1920/1080" alt="texture" className="w-full h-full object-cover grayscale" referrerPolicy="no-referrer" />
      </div>

      <div className="max-w-[1400px] mx-auto px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-32 items-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1 }}
          >
             <div className="relative">
                <div className="aspect-[4/5] rounded-[200px] overflow-hidden border-[15px] border-white/5">
                   <img src="https://picsum.photos/seed/spa-lady/800/1000" alt="Spa" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                </div>
                <div className="absolute -bottom-16 -right-16 bg-white p-12 text-pearl-black hidden xl:block shadow-2xl text-current">
                   <div className="flex items-center gap-4 mb-6">
                      <Star className="text-pearl-gold fill-pearl-gold" />
                      <Star className="text-pearl-gold fill-pearl-gold" />
                      <Star className="text-pearl-gold fill-pearl-gold" />
                      <Star className="text-pearl-gold fill-pearl-gold" />
                      <Star className="text-pearl-gold fill-pearl-gold" />
                   </div>
                   <div className="text-3xl font-serif italic mb-2">Đẳng Cấp 6 Sao</div>
                   <p className="text-xs uppercase tracking-widest text-pearl-black/40">Dịch vụ cá nhân hóa tuyệt đối</p>
                </div>
             </div>
          </motion.div>

          <div className="text-current">
            <span className="text-pearl-gold text-xs uppercase tracking-[0.5em] font-bold block mb-8 italic">TRẢI NGHIỆM ĐỘC BẢN</span>
            <h2 className="text-5xl md:text-7xl font-serif mb-16 leading-tight tracking-tight text-white">Hành Trình <br/> <span className="text-gold-gradient font-light">Đánh Thức Giác Quan</span></h2>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-12 gap-y-20">
              {EXPERIENCES.map((ex, idx) => (
                <div key={idx} className="group cursor-default">
                  <div className="mb-6 w-12 h-12 flex items-center justify-center text-pearl-gold border border-white/10 group-hover:bg-pearl-gold group-hover:text-pearl-black transition-all duration-500 text-current">
                    {ex.icon}
                  </div>
                  <h4 className="text-[10px] uppercase tracking-widest font-bold text-pearl-gold mb-2">{ex.subtitle}</h4>
                  <h5 className="text-2xl font-serif mb-4 italic text-white">{ex.title}</h5>
                  <p className="text-white/40 font-light text-sm leading-relaxed">{ex.desc}</p>
                </div>
              ))}
            </div>

            <button className="mt-20 group flex items-center gap-4 text-[10px] font-bold uppercase tracking-widest border-b border-pearl-gold pb-4 hover:gap-8 transition-all text-white">
               XEM TOÀN BỘ HOẠT ĐỘNG <ArrowRight size={14} className="text-pearl-gold" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

const Offers = () => {
  return (
    <section id="offers" className="py-32 md:py-48 bg-white border-y border-pearl-sand">
      <div className="max-w-[1400px] mx-auto px-8">
        <div className="text-center mb-24">
           <span className="text-pearl-gold text-[10px] uppercase tracking-[0.5em] font-bold block mb-4">ƯU ĐÃI ĐẶC QUYỀN</span>
           <h2 className="text-5xl md:text-6xl font-serif text-pearl-azure">Kỳ Nghỉ Trong Mơ</h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          {OFFERS.map((offer) => (
            <div key={offer.id} className="relative group overflow-hidden cursor-pointer h-[500px]">
               <img src={offer.img} alt={offer.title} className="w-full h-full object-cover transition-transform duration-[2s] group-hover:scale-110" referrerPolicy="no-referrer" />
               <div className="absolute inset-0 bg-gradient-to-t from-pearl-black/90 via-transparent to-transparent" />
               <div className="absolute bottom-0 left-0 w-full p-12 text-white text-current">
                  <span className="inline-block px-4 py-1.5 bg-pearl-gold text-[10px] font-bold uppercase tracking-widest mb-6">{offer.tag}</span>
                  <h3 className="text-4xl font-serif italic mb-4 text-white">{offer.title}</h3>
                  <p className="text-white/60 font-light mb-8 max-w-sm">{offer.desc}</p>
                  <button className="text-[10px] font-bold uppercase tracking-[0.3em] border-b border-white pb-2 hover:text-pearl-gold transition-colors text-white">KHÁM PHÁ CHI TIẾT</button>
               </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

const Gallery = () => {
  return (
    <section id="gallery" className="py-24 bg-pearl-black">
      <div className="flex gap-4 overflow-x-auto no-scrollbar pb-10">
        {[1,2,3,4,5,6].map((idx) => (
          <div key={idx} className="flex-shrink-0 w-[400px] aspect-[4/5] overflow-hidden group relative">
             <img 
               src={`https://picsum.photos/seed/peak-resort-${idx}/800/1000`} 
               alt={`gallery-${idx}`}
               className="w-full h-full object-cover grayscale transition-all duration-[1.5s] group-hover:grayscale-0 group-hover:scale-105" 
               referrerPolicy="no-referrer"
             />
             <div className="absolute inset-0 bg-pearl-gold/10 opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
        ))}
      </div>
    </section>
  );
};

const Testimonials = () => {
  return (
    <section className="py-32 md:py-48 bg-pearl-cream border-t border-pearl-sand">
      <div className="max-w-7xl mx-auto px-6 text-center">
         <h2 className="text-4xl md:text-6xl font-serif italic mb-24 tracking-tight leading-snug max-w-4xl mx-auto text-pearl-azure">
            "Sự giao thoa hoàn hảo giữa kiến trúc hiện đại và <span className="text-pearl-gold">biển cả thuần khiết.</span>"
         </h2>
         
         <div className="grid grid-cols-1 md:grid-cols-2 gap-20">
            {REVIEWS.map((review, idx) => (
               <div key={idx} className="bg-white p-16 relative shadow-sm border border-pearl-sand">
                  <div className="absolute -top-10 left-1/2 -translate-x-1/2 w-20 h-20 rounded-full overflow-hidden border-4 border-pearl-cream shadow-lg">
                     <img src={review.avatar} alt={review.name} referrerPolicy="no-referrer" />
                  </div>
                  <p className="text-pearl-azure/60 font-light italic leading-relaxed mb-8">"{review.quote}"</p>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-pearl-black">
                     {review.name} <span className="mx-2 opacity-20">|</span> <span className="text-pearl-gold">{review.city}</span>
                  </div>
               </div>
            ))}
         </div>
      </div>
    </section>
  );
};

const ContactSection = () => {
  const [formData, setFormData] = useState({ name: '', email: '', phone: '', message: '' });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const { t } = React.useContext(LanguageContext);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await addDoc(collection(db, 'inquiries'), {
        ...formData,
        status: 'new',
        createdAt: serverTimestamp()
      });
      setSuccess(true);
      setFormData({ name: '', email: '', phone: '', message: '' });
      setTimeout(() => setSuccess(false), 5000);
    } catch (error) {
      console.error("Error submitting inquiry:", error);
      alert(t('contact.error') || "Lỗi. Thử lại sau.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="contact" className="py-32 md:py-48 bg-pearl-azure text-white relative overflow-hidden">
      <div className="absolute top-0 right-0 w-1/3 h-full bg-white/5 -skew-x-12 translate-x-1/2" />
      <div className="max-w-[1400px] mx-auto px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-32 items-center">
          <div>
            <span className="text-pearl-gold text-[10px] uppercase tracking-[0.5em] font-bold block mb-8">{t('contact.title')}</span>
            <h2 className="text-5xl md:text-8xl font-serif mb-12 tracking-tight leading-[0.9]">{t('contact.subtitleLine1')} <br/> <span className="italic font-light text-gold-gradient">{t('contact.subtitleLine2')}</span></h2>
            <p className="text-white/40 font-light text-xl max-w-md leading-relaxed mb-12">
              {t('contact.desc')}
            </p>
            <div className="space-y-6 text-current">
               <div className="flex items-center gap-4 text-pearl-gold">
                  <Phone size={20} /> <span className="text-white font-medium text-lg">+84 (24) 8888 6666</span>
               </div>
               <div className="flex items-center gap-4 text-pearl-gold">
                  <Mail size={20} /> <span className="text-white font-medium text-lg">concierge@azurepearl.com</span>
               </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="bg-white p-12 md:p-16 text-pearl-black shadow-2xl">
            <h3 className="text-3xl font-serif italic mb-10 text-pearl-azure">{t('contact.formTitle')}</h3>
            <div className="space-y-8">
               <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-2">
                     <label className="text-[10px] uppercase font-bold text-pearl-azure/40">{t('contact.name')}</label>
                     <input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full border-b border-pearl-sand py-2 focus:border-pearl-gold outline-none font-serif italic" />
                  </div>
                  <div className="space-y-2">
                     <label className="text-[10px] uppercase font-bold text-pearl-azure/40">{t('contact.phone')}</label>
                     <input required type="tel" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="w-full border-b border-pearl-sand py-2 focus:border-pearl-gold outline-none font-serif italic" />
                  </div>
               </div>
               <div className="space-y-2">
                  <label className="text-[10px] uppercase font-bold text-pearl-azure/40">Email</label>
                  <input required type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full border-b border-pearl-sand py-2 focus:border-pearl-gold outline-none font-serif italic" />
               </div>
               <div className="space-y-2">
                  <label className="text-[10px] uppercase font-bold text-pearl-azure/40">{t('contact.message')}</label>
                  <textarea required rows={4} value={formData.message} onChange={e => setFormData({...formData, message: e.target.value})} className="w-full border border-pearl-sand p-4 focus:border-pearl-gold outline-none font-light text-sm" />
               </div>
               <button disabled={loading} className="w-full py-5 bg-pearl-black text-white font-bold uppercase tracking-widest text-[10px] hover:bg-pearl-gold transition-all disabled:opacity-50">
                  {loading ? t('contact.sending') : t('contact.submit')}
               </button>
               {success && (
                 <p className="text-green-600 text-sm font-medium text-center mt-4">{t('contact.success')}</p>
               )}
            </div>
          </form>
        </div>
      </div>
    </section>
  );
};

const InquiryManager = () => {
  const [inquiries, setInquiries] = useState<any[]>([]);

  useEffect(() => {
    const q = query(collection(db, 'inquiries'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      setInquiries(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, []);

  const updateStatus = async (id: string, status: string) => {
    await updateDoc(doc(db, 'inquiries', id), { status });
  };

  const deleteInquiry = async (id: string) => {
    if (confirm("Xóa yêu cầu này?")) await deleteDoc(doc(db, 'inquiries', id));
  };

  return (
    <div className="space-y-6">
      {inquiries.length === 0 ? (
        <div className="text-center py-10 text-pearl-azure/40 italic">Chưa có yêu cầu liên hệ nào.</div>
      ) : (
        inquiries.map(inq => (
          <div key={inq.id} className={`p-6 border ${inq.status === 'new' ? 'border-pearl-gold bg-pearl-gold/5' : 'border-pearl-sand'} relative group`}>
             <div className="flex justify-between items-start mb-4">
                <div>
                   <h4 className="font-serif italic text-xl text-pearl-azure">{inq.name}</h4>
                   <p className="text-[10px] text-pearl-black/40 uppercase tracking-widest">{inq.email} • {inq.phone}</p>
                </div>
                <div className="flex gap-2">
                   <select 
                     value={inq.status} 
                     onChange={(e) => updateStatus(inq.id, e.target.value)}
                     className="text-[9px] uppercase font-bold tracking-widest bg-white border border-pearl-sand px-2 py-1 outline-none"
                   >
                      <option value="new">Mới</option>
                      <option value="read">Đã đọc</option>
                      <option value="replied">Đã phản hồi</option>
                   </select>
                   <button onClick={() => deleteInquiry(inq.id)} className="p-1 text-pearl-black/20 hover:text-red-500 transition-colors"><Trash2 size={14} /></button>
                </div>
             </div>
             <p className="text-sm font-light text-pearl-azure/70 leading-relaxed mb-4">{inq.message}</p>
             <div className="text-[9px] text-pearl-black/20 uppercase tracking-widest">
                Gửi lúc: {inq.createdAt?.toDate().toLocaleString('vi-VN')}
             </div>
          </div>
        ))
      )}
    </div>
  );
};

const Footer = () => {
  const { t } = React.useContext(LanguageContext);
  const navItems = NAVIGATION(t);
  
  return (
    <footer className="bg-pearl-azure text-white pt-32 pb-12 border-t border-white/5">
      <div className="max-w-[1400px] mx-auto px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-20 mb-32">
          <div className="md:col-span-5 text-current">
            <div className="text-3xl font-serif italic mb-10 tracking-widest uppercase text-white">AZURE <span className="font-light">PEARL</span></div>
            <p className="text-white/40 max-w-md mb-12 text-lg font-light leading-relaxed">
              {t('contact.desc')}
            </p>
            <div className="flex gap-4">
              <input type="email" placeholder="Email" className="bg-white/5 border border-white/10 px-6 py-4 flex-grow focus:outline-none focus:border-pearl-gold transition-colors text-sm text-white" />
              <button className="bg-pearl-gold px-8 text-pearl-black font-bold uppercase text-[10px] tracking-widest hover:bg-white transition-colors">OK</button>
            </div>
          </div>

          <div className="md:col-span-2 space-y-8 text-current">
            <h6 className="text-[10px] uppercase tracking-[0.4em] font-bold text-pearl-gold">{t('admin.login').toUpperCase()}</h6>
            <div className="flex flex-col gap-5 text-sm font-light text-white/40">
              {navItems.map(item => (
                <a key={item.name} href={item.href} className="hover:text-white transition-colors uppercase tracking-widest text-[10px]">{item.name}</a>
              ))}
            </div>
          </div>

          <div className="md:col-span-2 space-y-8 text-current">
            <h6 className="text-[10px] uppercase tracking-[0.4em] font-bold text-pearl-gold">CHÍNH SÁCH</h6>
            <div className="flex flex-col gap-5 text-[10px] font-light text-white/40 uppercase tracking-widest">
               <a href="#" className="hover:text-white transition-colors">Quy định chung</a>
               <a href="#" className="hover:text-white transition-colors">Chính sách bảo mật</a>
               <a href="#" className="hover:text-white transition-colors">Chế độ hoàn hủy</a>
               <a href="#" className="hover:text-white transition-colors">Hợp tác doanh nghiệp</a>
            </div>
          </div>

          <div className="md:col-span-3 space-y-8 text-current">
             <h6 className="text-[10px] uppercase tracking-[0.4em] font-bold text-pearl-gold">LIÊN HỆ</h6>
             <div className="flex flex-col gap-6 text-sm font-light text-white/40">
                <div className="flex gap-4">
                   <MapPin size={18} className="text-pearl-gold flex-shrink-0" />
                   <span>Đảo Ngọc, Vịnh Resort, Phú Quốc, Việt Nam</span>
                </div>
                <div className="flex gap-4">
                   <Phone size={18} className="text-pearl-gold flex-shrink-0" />
                   <span>+84 (24) 8888 6666</span>
                </div>
                <div className="flex gap-4">
                   <Mail size={18} className="text-pearl-gold flex-shrink-0" />
                   <span>info@azurepearl.com</span>
                </div>
             </div>
          </div>
        </div>

        <div className="pt-12 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-10 text-current">
          <div className="text-[9px] uppercase tracking-[0.4em] text-white/20">© 2026 THE AZURE PEARL RESORT - THÀNH VIÊN CỦA AZURE COLLECTION</div>
          <div className="flex gap-8 text-[9px] uppercase tracking-[0.4em] text-white/20">
             <Instagram className="hover:text-white cursor-pointer" size={18} />
             <Facebook className="hover:text-white cursor-pointer" size={18} />
             <Twitter className="hover:text-white cursor-pointer" size={18} />
          </div>
        </div>
      </div>
    </footer>
  );
};

export default function App() {
  const [lang, setLang] = useState<'vi' | 'en'>('vi');
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  const t = (path: string) => {
    const keys = path.split('.');
    let result = TRANSLATIONS[lang];
    for (const key of keys) {
      if (!result || result[key] === undefined) return path;
      result = result[key];
    }
    return result;
  };

  // Site Content State
  const [siteData, setSiteData] = useState<any>({
    hero: null,
    rooms: [],
    services: [],
    offers: [],
    reviews: []
  });

  // Admin Panel State
  const [editingEntity, setEditingEntity] = useState<{ type: string, data: any } | null>(null);
  const [showInbox, setShowInbox] = useState(false);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const adminStatus = await checkIsAdmin(u.uid);
        setIsAdmin(adminStatus);
      } else {
        setIsAdmin(false);
      }
      setAuthLoading(false);
    });

    // Listeners for content
    const unsubHero = onSnapshot(doc(db, 'settings', 'hero'), (snap) => {
      if (snap.exists()) setSiteData((prev: any) => ({ ...prev, hero: snap.data() }));
    });

    const unsubRooms = onSnapshot(query(collection(db, 'rooms'), orderBy('order', 'asc')), (snap) => {
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setSiteData((prev: any) => ({ ...prev, rooms: list }));
    });

    const unsubServices = onSnapshot(query(collection(db, 'services'), orderBy('order', 'asc')), (snap) => {
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setSiteData((prev: any) => ({ ...prev, services: list }));
    });

    return () => {
      unsubAuth();
      unsubHero();
      unsubRooms();
      unsubServices();
    };
  }, []);

  const handleAdminLogin = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (result.user.email === ADMIN_EMAIL) {
        await setDoc(doc(db, 'admins', result.user.uid), {
          email: result.user.email,
          createdAt: serverTimestamp()
        });
        setIsAdmin(true);
      }
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  const handleLogout = () => signOut(auth);

  const saveEntity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEntity) return;

    try {
      const { type, data } = editingEntity;
      if (type === 'hero') {
        await setDoc(doc(db, 'settings', 'hero'), data);
      } else if (['rooms', 'services', 'offers', 'reviews'].includes(type)) {
        if (data.id) {
          await updateDoc(doc(db, type, data.id), data);
        } else {
          await addDoc(collection(db, type), { ...data, order: siteData[type].length });
        }
      }
      setEditingEntity(null);
    } catch (error) {
      console.error("Error saving entity:", error);
      alert("Lỗi lưu dữ liệu. Kiểm tra quyền Admin.");
    }
  };

  const deleteEntity = async (type: string, id: string) => {
    if (window.confirm("Xóa mục này?")) {
      await deleteDoc(doc(db, type, id));
    }
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      <main className="relative selection:bg-pearl-gold selection:text-white scroll-smooth bg-pearl-cream overflow-x-hidden">
        <Navbar />
        <EditableSection id="hero" title="HERO" isAdmin={isAdmin} onEdit={() => setEditingEntity({ type: 'hero', data: siteData.hero || DEFAULT_HERO })}>
          <Hero data={siteData.hero} />
        </EditableSection>
      <QuickSearch />
      <Accommodations 
        data={siteData.rooms} 
        isAdmin={isAdmin} 
        onEdit={(room) => setEditingEntity({ type: 'rooms', data: room })}
        onAdd={() => setEditingEntity({ type: 'rooms', data: { category: '', title: '', desc: '', price: '', img: '' } })}
        onDelete={(id) => deleteEntity('rooms', id)}
      />
      
      {/* Divider */}
      <div className="bg-pearl-cream py-20 flex justify-center">
         <div className="w-px h-32 bg-pearl-sand" />
      </div>

      <Experience />
      <Offers />
      <BlogSection isAdmin={isAdmin} />
      <ContactSection />
      <Gallery />
      <Testimonials />
      
      <div className="bg-pearl-cream py-10 border-t border-pearl-sand flex justify-center items-center gap-6">
        {!user ? (
          <button onClick={handleAdminLogin} className="flex items-center gap-2 text-[9px] uppercase tracking-widest text-pearl-azure/40 hover:text-pearl-gold transition-colors">
            <LogIn size={12} /> Quản trị viên
          </button>
        ) : (
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2 text-[9px] uppercase tracking-widest text-pearl-gold font-bold">
              <UserIcon size={12} /> {user.displayName} {isAdmin && '(Admin)'}
            </div>
            {isAdmin && (
              <button onClick={() => setShowInbox(true)} className="flex items-center gap-2 text-[9px] uppercase tracking-widest text-pearl-azure hover:text-pearl-gold transition-colors relative">
                <Mail size={12} /> Hòm thư yêu cầu
                <div className="absolute -top-1 -right-1 w-1.5 h-1.5 bg-red-500 rounded-full animate-ping" />
              </button>
            )}
            <button onClick={handleLogout} className="flex items-center gap-2 text-[9px] uppercase tracking-widest text-pearl-azure/40 hover:text-red-500 transition-colors">
              <LogOut size={12} /> Đăng xuất
            </button>
          </div>
        )}
      </div>

      {/* Universal Editor Modal */}
      <AnimatePresence>
        {editingEntity && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setEditingEntity(null)} className="absolute inset-0 bg-pearl-black/95 backdrop-blur-md" />
            <motion.form 
              onSubmit={saveEntity}
              initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
              className="relative w-full max-w-3xl bg-white p-12 shadow-2xl overflow-y-auto max-h-[90vh] no-scrollbar scroll-smooth"
            >
              <h3 className="text-3xl font-serif italic text-pearl-azure mb-10 border-b border-pearl-sand pb-6">Quản lý: {editingEntity.type.toUpperCase()}</h3>
              <div className="space-y-6">
                {Object.entries(editingEntity.data).map(([key, val]) => {
                  if (['id', 'order', 'createdAt', 'updatedAt'].includes(key)) return null;
                  return (
                    <div key={key} className="space-y-2">
                       <label className="text-[10px] uppercase font-bold text-pearl-azure/40 tracking-widest">{key}</label>
                       {key.toLowerCase().includes('desc') || key === 'content' ? (
                         <textarea 
                           className="w-full border border-pearl-sand p-4 focus:border-pearl-gold outline-none font-light text-sm" 
                           rows={4} value={val as string} onChange={e => setEditingEntity({ ...editingEntity, data: { ...editingEntity.data, [key]: e.target.value } })}
                         />
                       ) : (
                         <input 
                           type="text" className="w-full border-b border-pearl-sand py-3 focus:border-pearl-gold outline-none font-serif italic text-lg"
                           value={val as string} onChange={e => setEditingEntity({ ...editingEntity, data: { ...editingEntity.data, [key]: e.target.value } })}
                         />
                       )}
                    </div>
                  );
                })}
              </div>
              <div className="mt-12 flex gap-4">
                <button type="submit" className="flex-1 py-5 bg-pearl-black text-white font-bold uppercase tracking-widest text-[10px] hover:bg-pearl-gold transition-all">LƯU THAY ĐỔI</button>
                <button type="button" onClick={() => setEditingEntity(null)} className="px-10 py-5 border border-pearl-sand text-pearl-black font-bold uppercase tracking-widest text-[10px]">HỦY</button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* Inbox Modal */}
      <AnimatePresence>
        {showInbox && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowInbox(false)} className="absolute inset-0 bg-pearl-black/95 backdrop-blur-md" />
            <motion.div 
              initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }}
              className="relative w-full max-w-4xl bg-white p-12 shadow-2xl overflow-y-auto max-h-[90vh] no-scrollbar"
            >
              <div className="flex justify-between items-center mb-10 border-b border-pearl-sand pb-6">
                 <h3 className="text-3xl font-serif italic text-pearl-azure">Hòm thư yêu cầu liên hệ</h3>
                 <button onClick={() => setShowInbox(false)} className="text-pearl-black/40 hover:text-pearl-black"><X size={24} /></button>
              </div>
              <InquiryManager />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <Footer />

      {/* Quick Booking Button Mobile */}
      <div className="fixed bottom-6 right-6 z-40 md:hidden">
         <a href="#contact" className="w-16 h-16 bg-pearl-gold rounded-full shadow-2xl flex items-center justify-center text-pearl-black ring-4 ring-white/20 animate-bounce">
            <Calendar size={24} />
         </a>
      </div>

      <div className="pointer-events-none fixed inset-0 z-10 bg-pearl-azure/5 mix-blend-overlay" />
    </main>
    </LanguageContext.Provider>
  );
}
