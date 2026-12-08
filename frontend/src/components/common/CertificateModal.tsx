import React from 'react';
import { Award, CheckCircle2, Download, ExternalLink, ShieldCheck, X } from 'lucide-react';
import type { Course, User } from '../../types';

interface CertificateModalProps {
  course: Course;
  user: User;
  completedDate: string;
  onClose: () => void;
}

export const CertificateModal: React.FC<CertificateModalProps> = ({
  course,
  user,
  completedDate,
  onClose,
}) => {
  const certId = `G6-CERT-${course.course_code}-${user.user_id.toString().padStart(4, '0')}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#002761]/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden border border-[#DAE1ED]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#DAE1ED] bg-[#F3F8FF]">
          <div className="flex items-center gap-2 text-[#002761] font-semibold">
            <ShieldCheck className="w-5 h-5 text-[#1B8057]" />
            Blockchain-Verified Completion Certificate
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#48546E] hover:bg-white hover:text-[#1F1F1F] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Certificate Canvas */}
        <div className="p-6 sm:p-8">
          <div className="relative border-2 border-[#0056D2]/25 rounded-xl p-6 sm:p-8 bg-gradient-to-br from-white via-[#F3F8FF]/50 to-[#E3EEFF]/40 text-center">
            <div className="flex items-center justify-between mb-6">
              <img src="/logo-transparent.png" alt="Course" className="h-7 object-contain" />
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#E6F6EF] text-[#1B8057] border border-[#B2E3CE]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                40-Block Finality Verified
              </span>
            </div>

            <div className="w-14 h-14 mx-auto rounded-full bg-[#E3EEFF] flex items-center justify-center mb-4">
              <Award className="w-7 h-7 text-[#0056D2]" />
            </div>

            <p className="text-xs uppercase tracking-[0.2em] font-semibold text-[#48546E] mb-2">
              Certificate of Completion
            </p>
            <p className="text-sm text-[#757575] mb-1">This certifies that</p>
            <h2 className="text-3xl font-bold text-[#002761] mb-2">{user.full_name}</h2>
            <p className="text-sm text-[#757575] mb-3">has successfully completed</p>
            <h3 className="text-xl font-bold text-[#0056D2] mb-4">{course.title}</h3>

            <p className="text-xs text-[#48546E] max-w-md mx-auto mb-6">
              Instructor: <strong className="text-[#1F1F1F]">{course.instructor_name}</strong> •{' '}
              {course.total_hours} Hours • Level: {course.difficulty_level}
            </p>

            <div className="grid grid-cols-2 gap-4 pt-5 border-t border-[#DAE1ED] text-left text-xs">
              <div>
                <p className="text-[#757575]">Credential ID</p>
                <p className="font-mono font-semibold text-[#002761] mt-0.5">{certId}</p>
              </div>
              <div className="text-right">
                <p className="text-[#757575]">Issued Date</p>
                <p className="font-semibold text-[#002761] mt-0.5">{completedDate}</p>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
            <a
              href="https://sepolia.etherscan.io"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-[#0056D2] bg-[#E3EEFF] hover:bg-[#D4E5FF]"
            >
              Verify On-Chain
              <ExternalLink className="w-4 h-4" />
            </a>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-white bg-[#0056D2] hover:bg-[#0048B0] cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Print / Save PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
