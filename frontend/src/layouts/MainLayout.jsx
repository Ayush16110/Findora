import Footer from '../components/layout/Footer';
import Navbar from '../components/layout/Navbar';
import ToastContainer from '../components/ui/ToastContainer';

export default function MainLayout({ children }) {
    return (
        <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0F172A]">
            <Navbar />
            <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">{children}</main>
            <Footer />
            <ToastContainer />
        </div>
    );
}
