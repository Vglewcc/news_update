import re
from datetime import datetime

import requests
from bs4 import BeautifulSoup

import security

# Official HCMUS FIT K2026 Curricula (QĐ 3108 & 3109/QĐ-KHTN ngày 30/09/2026)
CURRICULA = {
    "fit-ttnt-2026": {
        "id": "fit-ttnt-2026",
        "name": "Trí tuệ nhân tạo (K2026 · 7480107)",
        "faculty": "Khoa Công nghệ thông tin - HCMUS",
        "total_credits": 138,
        "official_url": "https://www.fit.hcmus.edu.vn/",
        "semesters": {
            1: [
                {"code": "ADD00031", "name": "Anh văn 1 (không tính GPA)", "credits": 3},
                {"code": "BAA00021", "name": "Thể dục 1 (không tính GPA)", "credits": 2},
                {"code": "MTH00021", "name": "Vi tích phân 1 [BB]", "credits": 4},
                {"code": "MTH00045", "name": "Toán rời rạc [BB]", "credits": 4},
                {"code": "CSC00009", "name": "Giới thiệu ngành Trí tuệ nhân tạo [BB]", "credits": 4},
                {"code": "CSC10013", "name": "Cơ sở lập trình cho trí tuệ nhân tạo [BB]", "credits": 4},
            ],
            2: [
                {"code": "BAA00022", "name": "Thể dục 2 (không tính GPA)", "credits": 2},
                {"code": "ADD00032", "name": "Anh văn 2 (không tính GPA)", "credits": 3},
                {"code": "BAA00004", "name": "Pháp luật đại cương [BB]", "credits": 3},
                {"code": "MTH00022", "name": "Vi tích phân 2 [BB]", "credits": 4},
                {"code": "MTH00035", "name": "Đại số tuyến tính [BB]", "credits": 4},
                {"code": "CSC10004", "name": "Cấu trúc dữ liệu và giải thuật [BB]", "credits": 4},
                {"code": "PHY00001", "name": "Vật lý đại cương 1 (Cơ - Nhiệt) [TC KHTN]", "credits": 3},
                {"code": "PHY00081", "name": "Thực hành Vật lý đại cương [TC KHTN]", "credits": 2},
            ],
            3: [
                {"code": "ADD00033", "name": "Anh văn 3 (không tính GPA)", "credits": 3},
                {"code": "MTH00044", "name": "Xác suất thống kê [BB]", "credits": 4},
                {"code": "MTH00050", "name": "Toán học tổ hợp [BB]", "credits": 4},
                {"code": "CSC10003", "name": "Phương pháp lập trình hướng đối tượng [BB]", "credits": 4},
                {"code": "CSC14003", "name": "Cơ sở trí tuệ nhân tạo [BB]", "credits": 4},
                {"code": "BAA00030", "name": "Giáo dục quốc phòng - An ninh (không tính GPA)", "credits": 4},
            ],
            4: [
                {"code": "ADD00034", "name": "Anh văn 4 (không tính GPA)", "credits": 3},
                {"code": "BAA00101", "name": "Triết học Mác - Lênin [BB]", "credits": 3},
                {"code": "BAA00005", "name": "Kinh tế đại cương (hoặc Tâm lý / PPL sáng tạo) [TC]", "credits": 2},
                {"code": "MTH00056", "name": "Phương pháp toán cho trí tuệ nhân tạo [TC Toán]", "credits": 4},
                {"code": "CSC10015", "name": "Tư duy tính toán cho trí tuệ nhân tạo [BB]", "credits": 4},
                {"code": "CSC10006", "name": "Cơ sở dữ liệu [BB]", "credits": 4},
                {"code": "CSC14005", "name": "Nhập môn học máy [TC ngành]", "credits": 4},
            ],
            5: [
                {"code": "BAA00102", "name": "Kinh tế chính trị Mác - Lênin [BB]", "credits": 2},
                {"code": "ENV00001", "name": "Môi trường đại cương (hoặc KHTĐ / Con người & MT) [TC]", "credits": 2},
                {"code": "CSC10007", "name": "Hệ điều hành [BB]", "credits": 4},
                {"code": "CSC10008", "name": "Mạng máy tính [BB]", "credits": 4},
                {"code": "CSC14004", "name": "Khai thác dữ liệu và ứng dụng [TC ngành]", "credits": 4},
                {"code": "CSC15006", "name": "Nhập môn xử lý ngôn ngữ tự nhiên [TC ngành]", "credits": 4},
            ],
            6: [
                {"code": "BAA00103", "name": "Chủ nghĩa xã hội khoa học [BB]", "credits": 2},
                {"code": "CSC10011", "name": "Công nghệ phần mềm cho hệ thống trí tuệ nhân tạo [BB]", "credits": 4},
                {"code": "CSC10009", "name": "Hệ thống máy tính [BB]", "credits": 2},
                {"code": "CSC16004", "name": "Thị giác máy tính [TC ngành]", "credits": 4},
                {"code": "CSC16109", "name": "Ứng dụng xử lý ảnh số và video số [TC]", "credits": 4},
            ],
            7: [
                {"code": "BAA00104", "name": "Lịch sử Đảng Cộng sản Việt Nam [BB]", "credits": 2},
                {"code": "CSC18001", "name": "Nhập môn học sâu [TC ngành]", "credits": 4},
                {"code": "CSC18002", "name": "Nhập môn Trí tuệ nhân tạo tạo sinh [TC ngành]", "credits": 4},
                {"code": "CSC18101", "name": "Trí tuệ nhân tạo cho an ninh thông tin [TC]", "credits": 4},
            ],
            8: [
                {"code": "BAA00003", "name": "Tư tưởng Hồ Chí Minh [BB]", "credits": 2},
                {"code": "CSC18106", "name": "Mô hình ngôn ngữ lớn [TC]", "credits": 4},
                {"code": "CSC10251", "name": "Khóa luận tốt nghiệp (hoặc Thực tập TN) [TC TN]", "credits": 10},
            ],
        },
    },
    "fit-cntn-2026": {
        "id": "fit-cntn-2026",
        "name": "Cử nhân Tài năng - CNTT (K2026 · QĐ 3109)",
        "faculty": "Khoa Công nghệ thông tin - HCMUS",
        "total_credits": 138,
        "official_url": "https://www.fit.hcmus.edu.vn/",
        "semesters": {
            1: [
                {"code": "BAA00021", "name": "Thể dục 1 (không tính GPA)", "credits": 2},
                {"code": "ADD00031", "name": "Anh văn 1 (không tính GPA)", "credits": 3},
                {"code": "MTH00021", "name": "Vi tích phân 1 [BB]", "credits": 4},
                {"code": "MTH00045", "name": "Toán rời rạc [BB]", "credits": 4},
                {"code": "CSC00004", "name": "Nhập môn công nghệ thông tin [BB]", "credits": 4},
                {"code": "CSC10012", "name": "Cơ sở lập trình [BB]", "credits": 4},
            ],
            2: [
                {"code": "BAA00022", "name": "Thể dục 2 (không tính GPA)", "credits": 2},
                {"code": "ADD00032", "name": "Anh văn 2 (không tính GPA)", "credits": 3},
                {"code": "BAA00004", "name": "Pháp luật đại cương [BB]", "credits": 3},
                {"code": "MTH00022", "name": "Vi tích phân 2 [BB]", "credits": 4},
                {"code": "MTH00035", "name": "Đại số tuyến tính [BB]", "credits": 4},
                {"code": "CSC10004", "name": "Cấu trúc dữ liệu và giải thuật [BB]", "credits": 4},
                {"code": "CSC10121", "name": "Kỹ năng mềm [TC CNTN]", "credits": 3},
                {"code": "PHY00001", "name": "Vật lý đại cương 1 (hoặc Hóa/Sinh 6 TC) [TC KHTN]", "credits": 3},
            ],
            3: [
                {"code": "ADD00033", "name": "Anh văn 3 (không tính GPA)", "credits": 3},
                {"code": "MTH00044", "name": "Xác suất thống kê [BB]", "credits": 4},
                {"code": "MTH00050", "name": "Toán học tổ hợp [BB]", "credits": 4},
                {"code": "CSC10003", "name": "Phương pháp lập trình hướng đối tượng [BB]", "credits": 4},
                {"code": "CSC10008", "name": "Mạng máy tính [BB]", "credits": 4},
                {"code": "BAA00030", "name": "Giáo dục quốc phòng - An ninh (không tính GPA)", "credits": 4},
            ],
            4: [
                {"code": "ADD00034", "name": "Anh văn 4 (không tính GPA)", "credits": 3},
                {"code": "BAA00101", "name": "Triết học Mác - Lênin [BB]", "credits": 3},
                {"code": "BAA00005", "name": "Kinh tế đại cương (hoặc Tâm lý / PPL sáng tạo) [TC]", "credits": 2},
                {"code": "MTH00051", "name": "Toán ứng dụng và thống kê [TC Toán]", "credits": 4},
                {"code": "CSC10014", "name": "Tư duy tính toán [BB]", "credits": 4},
                {"code": "CSC10006", "name": "Cơ sở dữ liệu [BB]", "credits": 4},
                {"code": "CSC10009", "name": "Hệ thống máy tính [BB]", "credits": 2},
                {"code": "CSC14008", "name": "Phương pháp nghiên cứu khoa học [BB]", "credits": 4},
            ],
            5: [
                {"code": "BAA00102", "name": "Kinh tế chính trị Mác - Lênin [BB]", "credits": 2},
                {"code": "ENV00001", "name": "Môi trường đại cương [TC]", "credits": 2},
                {"code": "CSC10007", "name": "Hệ điều hành [BB]", "credits": 4},
                {"code": "CSC13002", "name": "Nhập môn công nghệ phần mềm [BB]", "credits": 4},
                {"code": "CSC14003", "name": "Cơ sở trí tuệ nhân tạo [BB]", "credits": 4},
                {"code": "CSC10105", "name": "Nhập môn tư duy thuật toán [TC CNTN]", "credits": 4},
            ],
            6: [
                {"code": "BAA00103", "name": "Chủ nghĩa xã hội khoa học [BB]", "credits": 2},
                {"code": "CSC14007", "name": "Nhập môn phân tích độ phức tạp thuật toán [BB]", "credits": 4},
                {"code": "CSC10106", "name": "Thuật toán tổ hợp và ứng dụng [TC CNTN]", "credits": 4},
                {"code": "CSC14004", "name": "Khai thác dữ liệu và ứng dụng [TC ngành]", "credits": 4},
            ],
            7: [
                {"code": "BAA00104", "name": "Lịch sử Đảng Cộng sản Việt Nam [BB]", "credits": 2},
                {"code": "CSC10107", "name": "Thực tập thực tế [TC CNTN]", "credits": 4},
                {"code": "CSC13007", "name": "Phát triển game (hoặc HP tự chọn ngành) [TC]", "credits": 4},
            ],
            8: [
                {"code": "BAA00003", "name": "Tư tưởng Hồ Chí Minh [BB]", "credits": 2},
                {"code": "CSC10251", "name": "Khóa luận tốt nghiệp [BB]", "credits": 10},
            ],
        },
    },
    "fit-cntt-2026": {
        "id": "fit-cntt-2026",
        "name": "Công nghệ thông tin (K2026 · 7480201)",
        "faculty": "Khoa Công nghệ thông tin - HCMUS",
        "total_credits": 138,
        "official_url": "https://www.fit.hcmus.edu.vn/",
        "semesters": {
            1: [
                {"code": "BAA00021", "name": "Thể dục 1 (không tính GPA)", "credits": 2},
                {"code": "ADD00031", "name": "Anh văn 1 (không tính GPA)", "credits": 3},
                {"code": "MTH00021", "name": "Vi tích phân 1 [BB]", "credits": 4},
                {"code": "MTH00045", "name": "Toán rời rạc [BB]", "credits": 4},
                {"code": "CSC00004", "name": "Nhập môn công nghệ thông tin [BB]", "credits": 4},
                {"code": "CSC10012", "name": "Cơ sở lập trình [BB]", "credits": 4},
            ],
            2: [
                {"code": "BAA00022", "name": "Thể dục 2 (không tính GPA)", "credits": 2},
                {"code": "ADD00032", "name": "Anh văn 2 (không tính GPA)", "credits": 3},
                {"code": "BAA00004", "name": "Pháp luật đại cương [BB]", "credits": 3},
                {"code": "MTH00022", "name": "Vi tích phân 2 [BB]", "credits": 4},
                {"code": "MTH00035", "name": "Đại số tuyến tính [BB]", "credits": 4},
                {"code": "CSC10004", "name": "Cấu trúc dữ liệu và giải thuật [BB]", "credits": 4},
                {"code": "PHY00001", "name": "Vật lý đại cương 1 (hoặc Hóa/Sinh 6 TC) [TC KHTN]", "credits": 3},
                {"code": "PHY00081", "name": "Thực hành Vật lý đại cương [TC KHTN]", "credits": 2},
            ],
            3: [
                {"code": "ADD00033", "name": "Anh văn 3 (không tính GPA)", "credits": 3},
                {"code": "MTH00044", "name": "Xác suất thống kê [BB]", "credits": 4},
                {"code": "MTH00050", "name": "Toán học tổ hợp [BB]", "credits": 4},
                {"code": "CSC10003", "name": "Phương pháp lập trình hướng đối tượng [BB]", "credits": 4},
                {"code": "CSC10008", "name": "Mạng máy tính [BB]", "credits": 4},
                {"code": "BAA00030", "name": "Giáo dục quốc phòng - An ninh (không tính GPA)", "credits": 4},
            ],
            4: [
                {"code": "ADD00034", "name": "Anh văn 4 (không tính GPA)", "credits": 3},
                {"code": "BAA00101", "name": "Triết học Mác - Lênin [BB]", "credits": 3},
                {"code": "BAA00005", "name": "Kinh tế đại cương (hoặc Tâm lý / PPL sáng tạo) [TC]", "credits": 2},
                {"code": "MTH00051", "name": "Toán ứng dụng và thống kê [TC Toán]", "credits": 4},
                {"code": "CSC10014", "name": "Tư duy tính toán [BB]", "credits": 4},
                {"code": "CSC10006", "name": "Cơ sở dữ liệu [BB]", "credits": 4},
                {"code": "CSC10009", "name": "Hệ thống máy tính [BB]", "credits": 2},
            ],
            5: [
                {"code": "BAA00102", "name": "Kinh tế chính trị Mác - Lênin [BB]", "credits": 2},
                {"code": "ENV00001", "name": "Môi trường đại cương [TC]", "credits": 2},
                {"code": "CSC10007", "name": "Hệ điều hành [BB]", "credits": 4},
                {"code": "CSC13002", "name": "Nhập môn công nghệ phần mềm [BB]", "credits": 4},
                {"code": "CSC14003", "name": "Cơ sở trí tuệ nhân tạo [BB]", "credits": 4},
                {"code": "CSC11004", "name": "Mạng máy tính nâng cao [TC chuyên ngành]", "credits": 4},
            ],
            6: [
                {"code": "BAA00103", "name": "Chủ nghĩa xã hội khoa học [BB]", "credits": 2},
                {"code": "CSC11006", "name": "Nhập môn điện toán đám mây [TC chuyên ngành]", "credits": 4},
                {"code": "CSC11007", "name": "Nhập môn DevOps [TC chuyên ngành]", "credits": 4},
                {"code": "CSC13008", "name": "Phát triển ứng dụng web [TC chuyên ngành]", "credits": 4},
            ],
            7: [
                {"code": "BAA00104", "name": "Lịch sử Đảng Cộng sản Việt Nam [BB]", "credits": 2},
                {"code": "CSC11008", "name": "Nhập môn an toàn thông tin [TC chuyên ngành]", "credits": 4},
                {"code": "CSC10102", "name": "Kiến tập nghề nghiệp [TC]", "credits": 2},
                {"code": "CSC13009", "name": "Phát triển phần mềm cho thiết bị di động [TC]", "credits": 4},
            ],
            8: [
                {"code": "BAA00003", "name": "Tư tưởng Hồ Chí Minh [BB]", "credits": 2},
                {"code": "CSC10251", "name": "Khóa luận tốt nghiệp (hoặc Thực tập TN) [TC TN]", "credits": 10},
            ],
        },
    },
    "fit-khmt-2026": {
        "id": "fit-khmt-2026",
        "name": "Khoa học máy tính (K2026 · 7480101)",
        "faculty": "Khoa Công nghệ thông tin - HCMUS",
        "total_credits": 138,
        "official_url": "https://www.fit.hcmus.edu.vn/",
        "semesters": {
            1: [
                {"code": "BAA00021", "name": "Thể dục 1 (không tính GPA)", "credits": 2},
                {"code": "ADD00031", "name": "Anh văn 1 (không tính GPA)", "credits": 3},
                {"code": "MTH00021", "name": "Vi tích phân 1 [BB]", "credits": 4},
                {"code": "MTH00045", "name": "Toán rời rạc [BB]", "credits": 4},
                {"code": "CSC00004", "name": "Nhập môn công nghệ thông tin [BB]", "credits": 4},
                {"code": "CSC10012", "name": "Cơ sở lập trình [BB]", "credits": 4},
            ],
            2: [
                {"code": "BAA00022", "name": "Thể dục 2 (không tính GPA)", "credits": 2},
                {"code": "ADD00032", "name": "Anh văn 2 (không tính GPA)", "credits": 3},
                {"code": "BAA00004", "name": "Pháp luật đại cương [BB]", "credits": 3},
                {"code": "MTH00022", "name": "Vi tích phân 2 [BB]", "credits": 4},
                {"code": "MTH00035", "name": "Đại số tuyến tính [BB]", "credits": 4},
                {"code": "CSC10004", "name": "Cấu trúc dữ liệu và giải thuật [BB]", "credits": 4},
                {"code": "PHY00001", "name": "Vật lý đại cương 1 (hoặc Hóa/Sinh 6 TC) [TC KHTN]", "credits": 3},
                {"code": "PHY00081", "name": "Thực hành Vật lý đại cương [TC KHTN]", "credits": 2},
            ],
            3: [
                {"code": "ADD00033", "name": "Anh văn 3 (không tính GPA)", "credits": 3},
                {"code": "MTH00044", "name": "Xác suất thống kê [BB]", "credits": 4},
                {"code": "MTH00050", "name": "Toán học tổ hợp [BB]", "credits": 4},
                {"code": "CSC10003", "name": "Phương pháp lập trình hướng đối tượng [BB]", "credits": 4},
                {"code": "CSC10008", "name": "Mạng máy tính [BB]", "credits": 4},
                {"code": "BAA00030", "name": "Giáo dục quốc phòng - An ninh (không tính GPA)", "credits": 4},
            ],
            4: [
                {"code": "ADD00034", "name": "Anh văn 4 (không tính GPA)", "credits": 3},
                {"code": "BAA00101", "name": "Triết học Mác - Lênin [BB]", "credits": 3},
                {"code": "BAA00005", "name": "Kinh tế đại cương [TC]", "credits": 2},
                {"code": "MTH00051", "name": "Toán ứng dụng và thống kê [TC Toán]", "credits": 4},
                {"code": "CSC10014", "name": "Tư duy tính toán [BB]", "credits": 4},
                {"code": "CSC10006", "name": "Cơ sở dữ liệu [BB]", "credits": 4},
                {"code": "CSC10009", "name": "Hệ thống máy tính [BB]", "credits": 2},
            ],
            5: [
                {"code": "BAA00102", "name": "Kinh tế chính trị Mác - Lênin [BB]", "credits": 2},
                {"code": "ENV00001", "name": "Môi trường đại cương [TC]", "credits": 2},
                {"code": "CSC10007", "name": "Hệ điều hành [BB]", "credits": 4},
                {"code": "CSC13002", "name": "Nhập môn công nghệ phần mềm [BB]", "credits": 4},
                {"code": "CSC14003", "name": "Cơ sở trí tuệ nhân tạo [BB]", "credits": 4},
                {"code": "CSC14005", "name": "Nhập môn học máy [TC chuyên ngành]", "credits": 4},
            ],
            6: [
                {"code": "BAA00103", "name": "Chủ nghĩa xã hội khoa học [BB]", "credits": 2},
                {"code": "CSC14004", "name": "Khai thác dữ liệu và ứng dụng [TC chuyên ngành]", "credits": 4},
                {"code": "CSC14007", "name": "Nhập môn phân tích độ phức tạp thuật toán [TC]", "credits": 4},
                {"code": "CSC14118", "name": "Nhập môn dữ liệu lớn [TC]", "credits": 4},
            ],
            7: [
                {"code": "BAA00104", "name": "Lịch sử Đảng Cộng sản Việt Nam [BB]", "credits": 2},
                {"code": "CSC14008", "name": "Phương pháp nghiên cứu khoa học [TC]", "credits": 4},
                {"code": "CSC14120", "name": "Lập trình song song [TC]", "credits": 4},
                {"code": "CSC15006", "name": "Nhập môn xử lý ngôn ngữ tự nhiên [TC]", "credits": 4},
            ],
            8: [
                {"code": "BAA00003", "name": "Tư tưởng Hồ Chí Minh [BB]", "credits": 2},
                {"code": "CSC10251", "name": "Khóa luận tốt nghiệp (hoặc Thực tập TN) [TC TN]", "credits": 10},
            ],
        },
    },
    "fit-ktpm-2026": {
        "id": "fit-ktpm-2026",
        "name": "Kỹ thuật phần mềm (K2026 · 7480103)",
        "faculty": "Khoa Công nghệ thông tin - HCMUS",
        "total_credits": 138,
        "official_url": "https://www.fit.hcmus.edu.vn/",
        "semesters": {
            1: [
                {"code": "BAA00021", "name": "Thể dục 1 (không tính GPA)", "credits": 2},
                {"code": "ADD00031", "name": "Anh văn 1 (không tính GPA)", "credits": 3},
                {"code": "MTH00021", "name": "Vi tích phân 1 [BB]", "credits": 4},
                {"code": "MTH00045", "name": "Toán rời rạc [BB]", "credits": 4},
                {"code": "CSC00004", "name": "Nhập môn công nghệ thông tin [BB]", "credits": 4},
                {"code": "CSC10012", "name": "Cơ sở lập trình [BB]", "credits": 4},
            ],
            2: [
                {"code": "BAA00022", "name": "Thể dục 2 (không tính GPA)", "credits": 2},
                {"code": "ADD00032", "name": "Anh văn 2 (không tính GPA)", "credits": 3},
                {"code": "BAA00004", "name": "Pháp luật đại cương [BB]", "credits": 3},
                {"code": "MTH00022", "name": "Vi tích phân 2 [BB]", "credits": 4},
                {"code": "MTH00035", "name": "Đại số tuyến tính [BB]", "credits": 4},
                {"code": "CSC10004", "name": "Cấu trúc dữ liệu và giải thuật [BB]", "credits": 4},
                {"code": "PHY00001", "name": "Vật lý đại cương 1 (hoặc Hóa/Sinh 6 TC) [TC KHTN]", "credits": 3},
                {"code": "PHY00081", "name": "Thực hành Vật lý đại cương [TC KHTN]", "credits": 2},
            ],
            3: [
                {"code": "ADD00033", "name": "Anh văn 3 (không tính GPA)", "credits": 3},
                {"code": "MTH00044", "name": "Xác suất thống kê [BB]", "credits": 4},
                {"code": "MTH00050", "name": "Toán học tổ hợp [BB]", "credits": 4},
                {"code": "CSC10003", "name": "Phương pháp lập trình hướng đối tượng [BB]", "credits": 4},
                {"code": "CSC10008", "name": "Mạng máy tính [BB]", "credits": 4},
                {"code": "BAA00030", "name": "Giáo dục quốc phòng - An ninh (không tính GPA)", "credits": 4},
            ],
            4: [
                {"code": "ADD00034", "name": "Anh văn 4 (không tính GPA)", "credits": 3},
                {"code": "BAA00101", "name": "Triết học Mác - Lênin [BB]", "credits": 3},
                {"code": "BAA00005", "name": "Kinh tế đại cương [TC]", "credits": 2},
                {"code": "MTH00051", "name": "Toán ứng dụng và thống kê [TC Toán]", "credits": 4},
                {"code": "CSC10014", "name": "Tư duy tính toán [BB]", "credits": 4},
                {"code": "CSC10006", "name": "Cơ sở dữ liệu [BB]", "credits": 4},
                {"code": "CSC10009", "name": "Hệ thống máy tính [BB]", "credits": 2},
            ],
            5: [
                {"code": "BAA00102", "name": "Kinh tế chính trị Mác - Lênin [BB]", "credits": 2},
                {"code": "ENV00001", "name": "Môi trường đại cương [TC]", "credits": 2},
                {"code": "CSC10007", "name": "Hệ điều hành [BB]", "credits": 4},
                {"code": "CSC13002", "name": "Nhập môn công nghệ phần mềm [BB]", "credits": 4},
                {"code": "CSC14003", "name": "Cơ sở trí tuệ nhân tạo [BB]", "credits": 4},
                {"code": "CSC13008", "name": "Phát triển ứng dụng web [TC ngành]", "credits": 4},
            ],
            6: [
                {"code": "BAA00103", "name": "Chủ nghĩa xã hội khoa học [BB]", "credits": 2},
                {"code": "CSC13003", "name": "Kiểm thử phần mềm [TC ngành]", "credits": 4},
                {"code": "CSC13005", "name": "Phân tích và quản lý yêu cầu phần mềm [TC ngành]", "credits": 4},
                {"code": "CSC13010", "name": "Thiết kế phần mềm [TC ngành]", "credits": 4},
                {"code": "CSC13009", "name": "Phát triển phần mềm cho thiết bị di động [TC]", "credits": 4},
            ],
            7: [
                {"code": "BAA00104", "name": "Lịch sử Đảng Cộng sản Việt Nam [BB]", "credits": 2},
                {"code": "CSC13006", "name": "Quản lý dự án phần mềm [TC ngành]", "credits": 4},
                {"code": "CSC13106", "name": "Kiến trúc phần mềm [TC]", "credits": 4},
                {"code": "CSC13124", "name": "Phát triển hệ thống tác tử Trí tuệ nhân tạo [TC]", "credits": 4},
            ],
            8: [
                {"code": "BAA00003", "name": "Tư tưởng Hồ Chí Minh [BB]", "credits": 2},
                {"code": "CSC10251", "name": "Khóa luận tốt nghiệp (hoặc Thực tập TN) [TC TN]", "credits": 10},
            ],
        },
    },
    "fit-httt-2026": {
        "id": "fit-httt-2026",
        "name": "Hệ thống thông tin (K2026 · 7480104)",
        "faculty": "Khoa Công nghệ thông tin - HCMUS",
        "total_credits": 138,
        "official_url": "https://www.fit.hcmus.edu.vn/",
        "semesters": {
            1: [
                {"code": "BAA00021", "name": "Thể dục 1 (không tính GPA)", "credits": 2},
                {"code": "ADD00031", "name": "Anh văn 1 (không tính GPA)", "credits": 3},
                {"code": "MTH00021", "name": "Vi tích phân 1 [BB]", "credits": 4},
                {"code": "MTH00045", "name": "Toán rời rạc [BB]", "credits": 4},
                {"code": "CSC00004", "name": "Nhập môn công nghệ thông tin [BB]", "credits": 4},
                {"code": "CSC10012", "name": "Cơ sở lập trình [BB]", "credits": 4},
            ],
            2: [
                {"code": "BAA00022", "name": "Thể dục 2 (không tính GPA)", "credits": 2},
                {"code": "ADD00032", "name": "Anh văn 2 (không tính GPA)", "credits": 3},
                {"code": "BAA00004", "name": "Pháp luật đại cương [BB]", "credits": 3},
                {"code": "MTH00022", "name": "Vi tích phân 2 [BB]", "credits": 4},
                {"code": "MTH00035", "name": "Đại số tuyến tính [BB]", "credits": 4},
                {"code": "CSC10004", "name": "Cấu trúc dữ liệu và giải thuật [BB]", "credits": 4},
                {"code": "PHY00001", "name": "Vật lý đại cương 1 (hoặc Hóa/Sinh 6 TC) [TC KHTN]", "credits": 3},
                {"code": "PHY00081", "name": "Thực hành Vật lý đại cương [TC KHTN]", "credits": 2},
            ],
            3: [
                {"code": "ADD00033", "name": "Anh văn 3 (không tính GPA)", "credits": 3},
                {"code": "MTH00044", "name": "Xác suất thống kê [BB]", "credits": 4},
                {"code": "MTH00050", "name": "Toán học tổ hợp [BB]", "credits": 4},
                {"code": "CSC10003", "name": "Phương pháp lập trình hướng đối tượng [BB]", "credits": 4},
                {"code": "CSC10008", "name": "Mạng máy tính [BB]", "credits": 4},
                {"code": "BAA00030", "name": "Giáo dục quốc phòng - An ninh (không tính GPA)", "credits": 4},
            ],
            4: [
                {"code": "ADD00034", "name": "Anh văn 4 (không tính GPA)", "credits": 3},
                {"code": "BAA00101", "name": "Triết học Mác - Lênin [BB]", "credits": 3},
                {"code": "BAA00005", "name": "Kinh tế đại cương [TC]", "credits": 2},
                {"code": "MTH00051", "name": "Toán ứng dụng và thống kê [TC Toán]", "credits": 4},
                {"code": "CSC10014", "name": "Tư duy tính toán [BB]", "credits": 4},
                {"code": "CSC10006", "name": "Cơ sở dữ liệu [BB]", "credits": 4},
                {"code": "CSC10009", "name": "Hệ thống máy tính [BB]", "credits": 2},
            ],
            5: [
                {"code": "BAA00102", "name": "Kinh tế chính trị Mác - Lênin [BB]", "credits": 2},
                {"code": "ENV00001", "name": "Môi trường đại cương [TC]", "credits": 2},
                {"code": "CSC10007", "name": "Hệ điều hành [BB]", "credits": 4},
                {"code": "CSC13002", "name": "Nhập môn công nghệ phần mềm [BB]", "credits": 4},
                {"code": "CSC14003", "name": "Cơ sở trí tuệ nhân tạo [BB]", "credits": 4},
                {"code": "CSC12002", "name": "Cơ sở dữ liệu nâng cao [TC ngành]", "credits": 4},
            ],
            6: [
                {"code": "BAA00103", "name": "Chủ nghĩa xã hội khoa học [BB]", "credits": 2},
                {"code": "CSC12001", "name": "An toàn và bảo mật dữ liệu trong hệ thống thông tin [TC ngành]", "credits": 4},
                {"code": "CSC12003", "name": "Hệ quản trị cơ sở dữ liệu [TC ngành]", "credits": 4},
                {"code": "CSC12004", "name": "Phân tích thiết kế hệ thống thông tin [TC ngành]", "credits": 4},
            ],
            7: [
                {"code": "BAA00104", "name": "Lịch sử Đảng Cộng sản Việt Nam [BB]", "credits": 2},
                {"code": "CSC12005", "name": "Phát triển ứng dụng hệ thống thông tin hiện đại [TC ngành]", "credits": 4},
                {"code": "CSC12107", "name": "Hệ thống thông tin phục vụ trí tuệ kinh doanh [TC]", "credits": 4},
                {"code": "CSC12111", "name": "Quản trị cơ sở dữ liệu hiện đại [TC]", "credits": 4},
            ],
            8: [
                {"code": "BAA00003", "name": "Tư tưởng Hồ Chí Minh [BB]", "credits": 2},
                {"code": "CSC10251", "name": "Khóa luận tốt nghiệp (hoặc Thực tập TN) [TC TN]", "credits": 10},
            ],
        },
    },
}

NON_GPA_CODES = {"ADD00031", "ADD00032", "ADD00033", "ADD00034", "BAA00021", "BAA00022", "BAA00030"}

# Attach faculty_key, class_prefixes & verified="full" to the 6 FIT K2026 programs (QĐ 3108 & 3109/QĐ-KHTN)
_FIT_PREFIXES = {
    "fit-ttnt-2026": ["TTNT", "AI"],
    "fit-cntn-2026": ["CNTN", "TN"],
    "fit-cntt-2026": ["CNTT", "CTT", "CLC"],
    "fit-khmt-2026": ["KHMT", "CS"],
    "fit-ktpm-2026": ["KTPM", "SE"],
    "fit-httt-2026": ["HTTT", "IS"],
}
for _pid, _pfxs in _FIT_PREFIXES.items():
    if _pid in CURRICULA:
        CURRICULA[_pid]["faculty_key"] = "fit"
        CURRICULA[_pid]["class_prefixes"] = _pfxs
        CURRICULA[_pid]["verified"] = "full"

# Load 8 additional 100% PDF-verified K2026 curricula (6 Khoa Toán - Tin học + 2 Khoa KH&CN Vật liệu)
# Extracted directly from Section 8 (Dự kiến kế hoạch giảng dạy) of official text-native K2026 PDFs.
import json as _json
import os as _os

_VERIFIED_JSON_PATH = _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), "data_curricula_verified.json")
if _os.path.exists(_VERIFIED_JSON_PATH):
    with open(_VERIFIED_JSON_PATH, "r", encoding="utf-8") as _vf:
        _verified_extra = _json.load(_vf)
    for _k, _v in _verified_extra.items():
        _v["semesters"] = {int(sk): sv for sk, sv in _v.get("semesters", {}).items()}
        _v["verified"] = "full"
        CURRICULA[_k] = _v


def _make_general_only_program(
    pid: str,
    name: str,
    faculty: str,
    faculty_key: str,
    total_credits: int,
    official_url: str,
    class_prefixes: list,
) -> dict:
    """
    Zero-hallucination curriculum entry for programs whose official PDFs are scanned images or 2025 fallback files.
    Contains ONLY 100% verified HCMUS common General Education courses + official PDF link (no fabricated major codes).
    """
    return {
        "id": pid,
        "name": name,
        "faculty": faculty,
        "faculty_key": faculty_key,
        "total_credits": total_credits,
        "official_url": official_url,
        "class_prefixes": class_prefixes,
        "verified": "general_only",
        "semesters": {
            1: [
                {"code": "ADD00031", "name": "Anh văn 1 (không tính GPA)", "credits": 3},
                {"code": "BAA00021", "name": "Thể dục 1 (không tính GPA)", "credits": 2},
                {"code": "BAA00004", "name": "Pháp luật đại cương [BB]", "credits": 3},
            ],
            2: [
                {"code": "ADD00032", "name": "Anh văn 2 (không tính GPA)", "credits": 3},
                {"code": "BAA00022", "name": "Thể dục 2 (không tính GPA)", "credits": 2},
                {"code": "BAA00101", "name": "Triết học Mác - Lênin [BB]", "credits": 3},
            ],
            3: [
                {"code": "ADD00033", "name": "Anh văn 3 (không tính GPA)", "credits": 3},
                {"code": "BAA00030", "name": "Giáo dục quốc phòng - An ninh (không tính GPA)", "credits": 4},
                {"code": "BAA00102", "name": "Kinh tế chính trị Mác - Lênin [BB]", "credits": 2},
            ],
            4: [
                {"code": "ADD00034", "name": "Anh văn 4 (không tính GPA)", "credits": 3},
                {"code": "BAA00103", "name": "Chủ nghĩa xã hội khoa học [BB]", "credits": 2},
            ],
            5: [
                {"code": "BAA00003", "name": "Tư tưởng Hồ Chí Minh [BB]", "credits": 2},
            ],
            6: [
                {"code": "BAA00104", "name": "Lịch sử Đảng Cộng sản Việt Nam [BB]", "credits": 2},
            ],
            7: [],
            8: [],
        },
    }


# Verified metadata + common HCMUS General Education only (official scanned K2026 PDFs & 2025 fallback PDFs)
_GENERAL_ONLY_PROGRAMS = [
    _make_general_only_program(
        "fit-apcs-2026",
        "Khoa học Máy tính - Tiên tiến APCS (K2026 · 7480101)",
        "Khoa Công nghệ thông tin - HCMUS",
        "fit",
        120,
        "https://hcmus.edu.vn/wp-content/uploads/2026/12/CTDT_2026_APCS_KH-MAY-TINH.pdf",
        ["APCS", "CTT_APCS"],
    ),
    _make_general_only_program(
        "mst-cntn-2026",
        "Cử nhân Tài năng Công nghệ Vật liệu (K2026 · 7510402)",
        "Khoa Khoa học & Công nghệ Vật liệu - HCMUS",
        "mst",
        135,
        "https://mst.hcmus.edu.vn/UserFile/editor/files/Ch%C6%B0%C6%A1ng%20tr%C3%ACnh%20%C4%91%C3%A0o%20t%E1%BA%A1o/CNVL_K26_CNTN.pdf",
        ["CNTN_VL"],
    ),
    _make_general_only_program(
        "phys-vatly-2026",
        "Vật lý học (K2026 · 7440102)",
        "Khoa Vật lý - Vật lý Kỹ thuật - HCMUS",
        "phys",
        136,
        "https://hcmus.edu.vn/wp-content/uploads/2026/12/CTDT_2026_DKD_VAT-LY.pdf",
        ["VLH", "PHY", "VATLY"],
    ),
    _make_general_only_program(
        "phys-vlykhoa-2026",
        "Vật lý Y khoa (K2026 · 7520403)",
        "Khoa Vật lý - Vật lý Kỹ thuật - HCMUS",
        "phys",
        135,
        "https://hcmus.edu.vn/wp-content/uploads/2026/12/CTDT_2026_DKD_VAT-LY-Y-KHOA.pdf",
        ["VLYK", "MEDPHY"],
    ),
    _make_general_only_program(
        "phys-cnvldtth-2026",
        "Công nghệ Vật lý Điện tử & Tin học (K2026 · 7440107)",
        "Khoa Vật lý - Vật lý Kỹ thuật - HCMUS",
        "phys",
        134,
        "https://hcmus.edu.vn/wp-content/uploads/2026/12/CTDT_2026_DKD_CN-VAT-LY-DIEN-TU-TIN-HOC.pdf",
        ["VLDT", "CNVLDT"],
    ),
    _make_general_only_program(
        "phys-haiduong-2026",
        "Hải dương học (K2026 · 7440228)",
        "Khoa Vật lý - Vật lý Kỹ thuật - HCMUS",
        "phys",
        133,
        "https://hcmus.edu.vn/wp-content/uploads/2026/12/CTDT_2026_DKD_HAI-DUONG-HOC.pdf",
        ["HDH", "OCEAN"],
    ),
    _make_general_only_program(
        "phys-kthn-2025",
        "Kỹ thuật Hạt nhân — 2025 (chưa cập nhật) · 7520402",
        "Khoa Vật lý - Vật lý Kỹ thuật - HCMUS",
        "phys",
        135,
        "https://drive.google.com/file/d/1kGo0AuPA5zElbJ0YE1iSFOz-p09RThv8/view",
        ["KTHN", "NUC"],
    ),
    _make_general_only_program(
        "phys-cnlt-2025",
        "Công nghệ Lượng tử — 2025 (chưa cập nhật)",
        "Khoa Vật lý - Vật lý Kỹ thuật - HCMUS",
        "phys",
        135,
        "https://drive.google.com/file/d/1NwcKrz38uvuAwhVePL6eAVOEEsDpcFxa/view",
        ["CNLT", "QUANTUM"],
    ),
    _make_general_only_program(
        "chem-hoahoc-2026",
        "Hóa học (K2026 · 7440112)",
        "Khoa Hóa học - HCMUS",
        "chem",
        134,
        "https://hcmus.edu.vn/wp-content/uploads/2026/12/CTDT_2026_DKD_HOA-HOC.pdf",
        ["HOH", "CHE", "HOA"],
    ),
    _make_general_only_program(
        "chem-cnkthh-2026",
        "Công nghệ Kỹ thuật Hóa học (K2026 · 7510401)",
        "Khoa Hóa học - HCMUS",
        "chem",
        135,
        "https://hcmus.edu.vn/wp-content/uploads/2026/12/CTDT_2026_DKD_CN-KT-HOA-HOC.pdf",
        ["KTHH", "CNKTHH"],
    ),
    _make_general_only_program(
        "bio-sinhhoc-2026",
        "Sinh học (K2026 · 7420101)",
        "Khoa Sinh học - Công nghệ Sinh học - HCMUS",
        "bio",
        135,
        "https://hcmus.edu.vn/wp-content/uploads/2026/12/CTDT_2026_DKD_SINH-HOC.pdf",
        ["SHH", "BIO", "SINH"],
    ),
    _make_general_only_program(
        "bio-cnsh-2026",
        "Công nghệ Sinh học (K2026 · 7420201)",
        "Khoa Sinh học - Công nghệ Sinh học - HCMUS",
        "bio",
        135,
        "https://hcmus.edu.vn/wp-content/uploads/2026/12/CTDT_2026_DKD_CN-SINH-HOC.pdf",
        ["CNSH", "BIOTECH"],
    ),
    _make_general_only_program(
        "fetel-dtvt-2026",
        "Công nghệ Kỹ thuật Điện tử - Viễn thông (K2026 · 7510302)",
        "Khoa Điện tử - Viễn thông - HCMUS",
        "fetel",
        136,
        "https://fetel.hcmus.edu.vn/wp-content/uploads/2026/11/Chuong-trinh-dao-tao-Khoa-2026-TCTA.pdf",
        ["DTVT", "FETEL", "DTV"],
    ),
    _make_general_only_program(
        "fetel-tkvm-2026",
        "Thiết kế Vi mạch — 2025 (chưa cập nhật) · 7520207",
        "Khoa Điện tử - Viễn thông - HCMUS",
        "fetel",
        136,
        "https://fetel.hcmus.edu.vn/wp-content/uploads/2025/02/Chuong-trinh-dao-tao-TKVM-2024.pdf",
        ["TKVM", "IC", "VLSI"],
    ),
    _make_general_only_program(
        "geo-diachat-2026",
        "Địa chất học — 2025 (chưa cập nhật) · 7440201",
        "Khoa Địa chất - HCMUS",
        "geo",
        134,
        "https://drive.google.com/file/d/1_dgXRndEMqh3HuDFaOGy6wvywIEG91iK/view?usp=sharing",
        ["DCH", "GEO", "DIACHAT"],
    ),
    _make_general_only_program(
        "geo-qltn-2026",
        "Kỹ thuật Địa chất — 2025 (chưa cập nhật) · 7520501",
        "Khoa Địa chất - HCMUS",
        "geo",
        134,
        "https://drive.google.com/file/d/1OIuh2ePzSNyECNk0tyZiiC2xeXvRdD3v/view?usp=sharing",
        ["KTDC", "QLTN"],
    ),
    _make_general_only_program(
        "env-khmt-2026",
        "Khoa học Môi trường (K2026 · 7440301)",
        "Khoa Môi trường - HCMUS",
        "env",
        135,
        "https://hcmus.edu.vn/wp-content/uploads/2026/12/CTDT_2026_DKD_KH-MOI-TRUONG.pdf",
        ["MTH", "ENV", "MOITRUONG"],
    ),
    _make_general_only_program(
        "env-cnktmt-2026",
        "Công nghệ Kỹ thuật Môi trường — 2025 (chưa cập nhật) · 7510406",
        "Khoa Môi trường - HCMUS",
        "env",
        135,
        "https://environment.hcmus.edu.vn/",
        ["KTMT", "CNKTMT"],
    ),
    _make_general_only_program(
        "fis-cngd-2025",
        "Công nghệ Giáo dục — 2025 (chưa cập nhật) · 7140103",
        "Khoa Khoa học Liên ngành - HCMUS",
        "fis",
        132,
        "https://drive.google.com/file/d/1oKDSMed2d6HJHHduLimwUQF1hQoNHuxj/view?usp=sharing",
        ["CNGD", "FIS", "EDTECH"],
    ),
]

for _prog in _GENERAL_ONLY_PROGRAMS:
    CURRICULA[_prog["id"]] = _prog

# Popular K2026 Phụ lục 1 Elective Courses (from official QĐ 3108 & 3109/QĐ-KHTN PDFs)
ELECTIVES_CATALOG = [
    {"code": "CSC10102", "name": "Kiến tập nghề nghiệp", "credits": 2},
    {"code": "CSC10103", "name": "Khởi nghiệp", "credits": 3},
    {"code": "CSC10104", "name": "Quy hoạch tuyến tính", "credits": 4},
    {"code": "CSC10105", "name": "Nhập môn tư duy thuật toán", "credits": 4},
    {"code": "CSC10106", "name": "Thuật toán tổ hợp và ứng dụng", "credits": 4},
    {"code": "CSC10107", "name": "Thực tập thực tế", "credits": 4},
    {"code": "CSC10108", "name": "Trực quan hóa dữ liệu", "credits": 4},
    {"code": "CSC10121", "name": "Kỹ năng mềm", "credits": 3},
    {"code": "CSC11004", "name": "Mạng máy tính nâng cao", "credits": 4},
    {"code": "CSC11006", "name": "Nhập môn điện toán đám mây", "credits": 4},
    {"code": "CSC11007", "name": "Nhập môn DevOps", "credits": 4},
    {"code": "CSC11008", "name": "Nhập môn an toàn thông tin", "credits": 4},
    {"code": "CSC11115", "name": "An ninh mạng", "credits": 4},
    {"code": "CSC11117", "name": "Hệ điều hành Linux và ứng dụng", "credits": 4},
    {"code": "CSC11123", "name": "An ninh trí tuệ nhân tạo", "credits": 4},
    {"code": "CSC11124", "name": "Bảo mật ứng dụng web và di động", "credits": 4},
    {"code": "CSC12002", "name": "Cơ sở dữ liệu nâng cao", "credits": 4},
    {"code": "CSC12004", "name": "Phân tích thiết kế hệ thống thông tin", "credits": 4},
    {"code": "CSC12106", "name": "Tương tác người - máy", "credits": 4},
    {"code": "CSC13003", "name": "Kiểm thử phần mềm", "credits": 4},
    {"code": "CSC13006", "name": "Quản lý dự án phần mềm", "credits": 4},
    {"code": "CSC13007", "name": "Phát triển game", "credits": 4},
    {"code": "CSC13008", "name": "Phát triển ứng dụng web", "credits": 4},
    {"code": "CSC13009", "name": "Phát triển phần mềm cho thiết bị di động", "credits": 4},
    {"code": "CSC13010", "name": "Thiết kế phần mềm", "credits": 4},
    {"code": "CSC13103", "name": "Nhập môn hệ thống phân tán", "credits": 4},
    {"code": "CSC13106", "name": "Kiến trúc phần mềm", "credits": 4},
    {"code": "CSC13124", "name": "Phát triển hệ thống tác tử Trí tuệ nhân tạo", "credits": 4},
    {"code": "CSC14004", "name": "Khai thác dữ liệu và ứng dụng", "credits": 4},
    {"code": "CSC14005", "name": "Nhập môn học máy", "credits": 4},
    {"code": "CSC14118", "name": "Nhập môn dữ liệu lớn", "credits": 4},
    {"code": "CSC14119", "name": "Nhập môn khoa học dữ liệu", "credits": 4},
    {"code": "CSC14120", "name": "Lập trình song song", "credits": 4},
    {"code": "CSC15003", "name": "Mã hóa ứng dụng", "credits": 4},
    {"code": "CSC15005", "name": "Nhập môn mã hóa - mật mã", "credits": 4},
    {"code": "CSC15006", "name": "Nhập môn xử lý ngôn ngữ tự nhiên", "credits": 4},
    {"code": "CSC15010", "name": "Blockchain và ứng dụng", "credits": 4},
    {"code": "CSC15109", "name": "Nhập môn tính toán lượng tử", "credits": 4},
    {"code": "CSC16004", "name": "Thị giác máy tính", "credits": 4},
    {"code": "CSC16114", "name": "Học sâu trong thị giác máy tính", "credits": 4},
    {"code": "CSC16115", "name": "Triển khai và vận hành hệ thống học máy (MLOps)", "credits": 4},
    {"code": "CSC17001", "name": "Phân tích dữ liệu thông minh", "credits": 4},
    {"code": "CSC17101", "name": "Hệ thống tư vấn", "credits": 4},
    {"code": "CSC18001", "name": "Nhập môn học sâu", "credits": 4},
    {"code": "CSC18002", "name": "Nhập môn Trí tuệ nhân tạo tạo sinh", "credits": 4},
    {"code": "CSC18106", "name": "Mô hình ngôn ngữ lớn (LLM)", "credits": 4},
]

DRL_CRITERIA = [
    {
        "key": "c1",
        "title": "1. Ý thức tham gia học tập",
        "max": 20,
        "hint": "Đi học đầy đủ, kết quả học tập, nghiên cứu khoa học, thi Olympic/học thuật.",
    },
    {
        "key": "c2",
        "title": "2. Ý thức chấp hành nội quy, quy chế nhà trường",
        "max": 25,
        "hint": "Chấp hành nội quy thi cử, đóng học phí/BHYT đúng hạn, không vi phạm quy chế.",
    },
    {
        "key": "c3",
        "title": "3. Tham gia hoạt động chính trị, xã hội, văn hóa, thể thao",
        "max": 20,
        "hint": "Xuân tình nguyện, Mùa hè xanh, hội thảo khoa/trường, CLB, thể thao.",
    },
    {
        "key": "c4",
        "title": "4. Ý thức công dân trong quan hệ cộng đồng",
        "max": 25,
        "hint": "Chấp hành pháp luật, tuyên truyền tích cực, hoạt động thiện nguyện/hiến máu.",
    },
    {
        "key": "c5",
        "title": "5. Công tác cán bộ lớp, Đoàn - Hội hoặc thành tích đặc biệt",
        "max": 10,
        "hint": "Ban cán sự lớp, BCH Đoàn/Hội, giải thưởng cấp trường/thành phố/quốc gia.",
    },
]


def detect_current_semester(class_code: str = "", cohort_year: int = 0) -> dict:
    """
    Auto-detect current academic term (HK1..HK8) from class code like '26TTNT1', '26CNT1', '24CTT1'
    or explicit admission year (e.g., 2026).
    """
    now = datetime.now()
    year_in = int(cohort_year) if cohort_year else 0
    if not year_in and class_code:
        m = re.search(r"(?:20)?(2[0-9]|1[8-9])", class_code.strip())
        if m:
            y = int(m.group(1))
            year_in = 2000 + y if y < 100 else y

    if not year_in:
        year_in = now.year

    if now.month >= 9:
        acad_start = now.year
        term_in_year = 1
        acad_label = f"HK1 ({acad_start}-{acad_start + 1})"
    elif now.month <= 1:
        acad_start = now.year - 1
        term_in_year = 1
        acad_label = f"HK1 ({acad_start}-{acad_start + 1})"
    elif now.month <= 6:
        acad_start = now.year - 1
        term_in_year = 2
        acad_label = f"HK2 ({acad_start}-{acad_start + 1})"
    else:
        acad_start = now.year - 1
        term_in_year = 2
        acad_label = f"HK Hè ({acad_start}-{acad_start + 1})"

    study_year = max(1, min(4, acad_start - year_in + 1))
    sem_num = max(1, min(8, (study_year - 1) * 2 + term_in_year))
    return {
        "cohort_year": year_in,
        "semester_number": sem_num,
        "academic_term": acad_label,
    }


def list_curricula_summary():
    return [
        {
            "id": c["id"],
            "name": c["name"],
            "faculty": c["faculty"],
            "faculty_key": c.get("faculty_key", "fit"),
            "total_credits": c["total_credits"],
            "official_url": c["official_url"],
            "class_prefixes": c.get("class_prefixes", []),
        }
        for c in CURRICULA.values()
    ]


def get_curriculum(program_id: str):
    return CURRICULA.get(program_id) or CURRICULA["fit-ttnt-2026"]


def import_curriculum_from_url(url: str) -> list:
    """Safely fetch a university curriculum page (with SSRF protection) and parse course rows."""
    ok, clean_url = security.validate_safe_url(url, resolve_dns=True)
    if not ok:
        raise ValueError(clean_url)

    resp = requests.get(
        clean_url,
        headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) NewsHubStudy/1.0"},
        timeout=12,
        allow_redirects=True,
    )
    ok_final, err_final = security.validate_safe_url(resp.url, resolve_dns=True)
    if not ok_final:
        raise ValueError(err_final)
    resp.raise_for_status()

    soup = BeautifulSoup(resp.text, "html.parser")
    code_re = re.compile(r"\b([A-Z]{2,4}\d{4,6})\b")
    courses = []
    seen = set()
    current_sem = 1

    for tr in soup.find_all("tr"):
        row_text = " ".join(tr.get_text(" ", strip=True).split())
        sem_m = re.search(r"học\s*kỳ\s*(\d)|hk\s*(\d)", row_text, re.I)
        if sem_m:
            val = int(sem_m.group(1) or sem_m.group(2))
            if 1 <= val <= 8:
                current_sem = val

        cells = [" ".join(td.get_text(" ", strip=True).split()) for td in tr.find_all(["td", "th"])]
        if len(cells) < 2:
            continue
        code_match = None
        code_idx = -1
        for idx, c in enumerate(cells):
            m = code_re.search(c)
            if m:
                code_match = m.group(1)
                code_idx = idx
                break
        if not code_match or code_match in seen:
            continue

        name = ""
        credits = 3
        for idx, c in enumerate(cells):
            if idx == code_idx:
                continue
            if re.fullmatch(r"\d{1,2}", c):
                v = int(c)
                if 1 <= v <= 12:
                    credits = v
            elif len(c) > len(name) and len(c) >= 4:
                name = c[:120]

        if name:
            seen.add(code_match)
            courses.append(
                {
                    "semester": current_sem,
                    "code": code_match,
                    "name": name,
                    "credits": credits,
                }
            )
        if len(courses) >= 80:
            break

    return courses
