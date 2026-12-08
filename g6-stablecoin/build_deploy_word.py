import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn

OUT = r"C:\Users\Admin\.gemini\antigravity\scratch\g6-stablecoin\Group6_Huong_Dan_Deploy_va_Demo.docx"

doc = docx.Document()

for section in doc.sections:
    section.top_margin = Inches(0.65)
    section.bottom_margin = Inches(0.65)
    section.left_margin = Inches(0.65)
    section.right_margin = Inches(0.65)

style = doc.styles["Normal"]
style.font.name = "Calibri"
style.font.size = Pt(10.5)

def set_cell_bg(cell, hex_color):
    shading = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{hex_color}"/>')
    cell._tc.get_or_add_tcPr().append(shading)

def set_cell_margins(cell, top=80, bottom=80, left=110, right=110):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = OxmlElement("w:tcMar")
    for m, val in [("top", top), ("bottom", bottom), ("left", left), ("right", right)]:
        node = OxmlElement(f"w:{m}")
        node.set(qn("w:w"), str(val))
        node.set(qn("w:type"), "dxa")
        tcMar.append(node)
    tcPr.append(tcMar)

def add_styled_table(headers, rows, col_widths, header_color="1C4587"):
    table = doc.add_table(rows=1 + len(rows), cols=len(headers))
    table.style = "Table Grid"
    table.alignment = WD_TABLE_ALIGNMENT.CENTER

    hdr_cells = table.rows[0].cells
    for i, text in enumerate(headers):
        hdr_cells[i].width = Inches(col_widths[i])
        set_cell_bg(hdr_cells[i], header_color)
        set_cell_margins(hdr_cells[i])
        p = hdr_cells[i].paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = p.add_run(text)
        run.bold = True
        run.font.color.rgb = RGBColor(255, 255, 255)
        run.font.size = Pt(10)

    for r_idx, row_data in enumerate(rows):
        row_cells = table.rows[r_idx + 1].cells
        bg = "F8FAFC" if r_idx % 2 == 1 else "FFFFFF"
        for c_idx, val in enumerate(row_data):
            row_cells[c_idx].width = Inches(col_widths[c_idx])
            set_cell_bg(row_cells[c_idx], bg)
            set_cell_margins(row_cells[c_idx])
            p = row_cells[c_idx].paragraphs[0]
            if c_idx == 0:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            run = p.add_run(val)
            run.font.size = Pt(9.5)
            if c_idx == 0:
                run.bold = True

    return table

# Title
title = doc.add_heading("HƯỚNG DẪN DEPLOY & DEMO HỆ THỐNG — NHÓM 6", level=1)
title.alignment = WD_ALIGN_PARAGRAPH.CENTER
subtitle = doc.add_paragraph("Website Bán Khóa Học Tích Hợp Cổng Thanh Toán Stablecoin (ERC-20), Ví HD BIP44 & Auto-Sweeping")
subtitle.alignment = WD_ALIGN_PARAGRAPH.CENTER
subtitle.runs[0].italic = True

# Section 1: Addresses
doc.add_heading("1. Thông tin Smart Contract & Địa chỉ Ví đã triển khai", level=2)
add_styled_table(
    ["Thành phần", "Mạng / Vai trò", "Địa chỉ / Thông số", "Link / Ghi chú"],
    [
        ["MockUSDC (Sepolia)", "Ethereum Sepolia Testnet", "0x88A4834b08A77acB3e94b180a01b7a19f575bd10", "https://sepolia.etherscan.io/address/0x88A4834b08A77acB3e94b180a01b7a19f575bd10"],
        ["Deployer / Customer (Sepolia)", "Ethereum Sepolia Testnet", "0xc5ca37E3876aa7e73b3473De556c724F670c9F92", "Giữ 1,000,000 mUSDC & 0.02962 SepoliaETH"],
        ["MockUSDC (Hardhat Local)", "Hardhat Local (Chain 31337)", "0x5FbDB2315678afecb367f032d93F642f64180aa3", "Deploy mặc định từ Account #0 của Hardhat"],
        ["Gas Station Wallet", "Bơm ETH phí gas Auto-Sweep", "0xD6bc035e668549baE8DB440745Ec8b170B74DE08", "Đã nạp ETH test (2.0 ETH Local & SepoliaETH)"],
        ["Enterprise Treasury Wallet", "Ví tổng nhận Stablecoin gom về", "0x86E0788724Ba9a28787f695cab68d8137DA427DD", "Lưu trong bảng treasury_configs & .env"],
        ["Master xPub (BIP44)", "Sinh ví HD từng đơn hàng", "xpub6EAe5Hsqox46HW6xKwp15e1bzPmZJb1dxy3PcaKrs9K4W7k26vy612o8u7fRS8gTBcPxSceWRoNqkhohfW83Qsh2H4uen5iHCtYyR3F9x97", "Backend dùng xPub; Private Key/Mnemonic giữ bảo mật trong .env"],
    ],
    [1.4, 1.3, 2.3, 2.2]
)

doc.add_paragraph("")

# Section 2A: Hardhat Local
doc.add_heading("2. Cách chạy & Demo với Hardhat Local (Nhanh nhất trên lớp, không phụ thuộc Wi-Fi)", level=2)
add_styled_table(
    ["Bước", "Thao tác", "Lệnh / Cấu hình chi tiết", "Kết quả"],
    [
        ["1", "Mở Terminal 1 (Node Local)", "cd C:\\Users\\Admin\\.gemini\\antigravity\\scratch\\g6-stablecoin\\contracts\nnpx hardhat node", "Chạy mạng Ethereum Local tại http://127.0.0.1:8545 (Chain ID: 31337) với 20 ví test (10,000 ETH/ví). Giữ cửa sổ này chạy liên tục."],
        ["2", "Mở Terminal 2 (Deploy Local)", "cd C:\\Users\\Admin\\.gemini\\antigravity\\scratch\\g6-stablecoin\\contracts\nnpx hardhat run scripts/deploy.js --network localhost", "In ra: MockUSDC deployed to: 0x5FbDB2315678afecb367f032d93F642f64180aa3 và tự nạp 2.0 ETH vào Gas Station."],
        ["3", "Cấu hình MetaMask Local", "- Add custom network: RPC http://127.0.0.1:8545, Chain ID 31337, Currency ETH.\n- Import Account #0 (Private Key từ Terminal 1).\n- Bấm Import tokens -> dán 0x5FbDB2315678afecb367f032d93F642f64180aa3.", "Ví MetaMask hiện 10,000 ETH và 1,000,000 mUSDC để bấm thanh toán đơn hàng."],
        ["4", "Tua nhanh 40 blocks khi Demo", "Invoke-RestMethod -Method Post -Uri \"http://127.0.0.1:8545\" -ContentType \"application/json\" -Body '{\"jsonrpc\":\"2.0\",\"method\":\"hardhat_mine\",\"params\":[\"0x28\"],\"id\":1}'", "Xác nhận đủ 40 blocks trong 1 giây -> kích hoạt Auto-Sweep Worker gom tiền về Treasury ngay lập tức."],
    ],
    [0.5, 1.4, 3.2, 2.1],
    header_color="274E13"
)

doc.add_paragraph("")

# Section 2B: Sepolia Testnet
doc.add_heading("3. Cách chạy & Demo với Sepolia Testnet (Mạng test thật có link Etherscan)", level=2)
add_styled_table(
    ["Bước", "Thao tác", "Lệnh / Cấu hình chi tiết", "Kết quả"],
    [
        ["1", "Chuẩn bị ví & SepoliaETH", "- Trên MetaMask bật 'Show test networks' -> chọn Sepolia.\n- Dùng Google Cloud Web3 Faucet xin SepoliaETH cho ví Customer.\n- Gửi 0.02 SepoliaETH sang Gas Station (0xD6bc035e668549baE8DB440745Ec8b170B74DE08).", "Đủ SepoliaETH để deploy contract, thanh toán và trả phí gas Auto-Sweep."],
        ["2", "Cấu hình contracts/.env", "Tạo file contracts/.env gồm:\nSEPOLIA_RPC_URL=\"https://eth-sepolia.g.alchemy.com/v2/<API_KEY>\"\nDEPLOYER_PRIVATE_KEY=\"0x<PRIVATE_KEY_METAMASK>\"", "Kết nối Hardhat với mạng Sepolia qua Alchemy RPC."],
        ["3", "Deploy lên Sepolia", "cd C:\\Users\\Admin\\.gemini\\antigravity\\scratch\\g6-stablecoin\\contracts\nnpx hardhat run scripts/deploy.js --network sepolia", "Contract MockUSDC đã deploy tại 0x88A4834b08A77acB3e94b180a01b7a19f575bd10."],
        ["4", "Kiểm tra trên Etherscan & MetaMask", "- Mở: https://sepolia.etherscan.io/address/0x88A4834b08A77acB3e94b180a01b7a19f575bd10 (chú ý chỉ có một tiền tố 0x).\n- Trên MetaMask chọn Sepolia -> Import tokens -> dán địa chỉ trên.", "Thấy giao dịch Contract Creation trên Etherscan và 1,000,000 mUSDC trên MetaMask."],
    ],
    [0.5, 1.4, 3.2, 2.1],
    header_color="0B5394"
)

doc.add_paragraph("")

# Section 4: DB & Demo Accounts
doc.add_heading("4. Khởi tạo Database (XAMPP) & Tài khoản Demo 3 Role", level=2)
doc.add_paragraph("Bật Apache + MySQL trên XAMPP -> mở phpMyAdmin -> tab SQL -> dán toàn bộ script g6_stablecoin (tab Records trên Google Docs) -> bấm Go để tạo 21 bảng & 210 records mẫu.")
add_styled_table(
    ["Role", "Họ tên", "Email đăng nhập", "Mật khẩu", "Nhiệm vụ khi Demo (09/12/2026)"],
    [
        ["Customer", "Pham Thi Ngoc Linh", "linh.pham@gmail.com", "linh123", "Tìm kiếm khóa học, Add to Cart, Checkout chọn Stablecoin ERC-20, thanh toán qua MetaMask (2 blocks mở khóa học ngay)."],
        ["Sales", "Nguyen Mai Anh", "maianh.sales@g6.edu", "maianh123", "Quản lý khóa học (CRUD), theo dõi đơn hàng (Pending/Confirming/Paid), xem biểu đồ doanh thu."],
        ["Technician", "Truong Quyen", "quyen.tech@g6.edu", "quyen123", "Kiểm tra Treasury Wallet (0x86E0...27DD), giám sát Event Watcher, Auto-Sweep Logs & link Etherscan."],
    ],
    [0.9, 1.4, 1.6, 0.9, 2.4]
)

doc.save(OUT)
print("Updated Word file:", OUT)
