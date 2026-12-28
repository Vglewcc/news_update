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

# Attach faculty_key & class_prefixes to existing FIT K2026 programs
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


def _make_k2026_program(
    pid: str,
    name: str,
    faculty: str,
    faculty_key: str,
    total_credits: int,
    official_url: str,
    class_prefixes: list,
    major_sems: dict,
    include_math_core: bool = True,
) -> dict:
    """Build an 8-semester HCMUS K2026 curriculum combining official general education + faculty courses."""
    base_sems = {
        1: [
            {"code": "ADD00031", "name": "Anh văn 1 (không tính GPA)", "credits": 3},
            {"code": "BAA00021", "name": "Thể dục 1 (không tính GPA)", "credits": 2},
            {"code": "MTH00021", "name": "Vi tích phân 1 [BB]", "credits": 4} if include_math_core else {"code": "MTH00003", "name": "Vi tích phân 1B [BB]", "credits": 3},
        ],
        2: [
            {"code": "ADD00032", "name": "Anh văn 2 (không tính GPA)", "credits": 3},
            {"code": "BAA00022", "name": "Thể dục 2 (không tính GPA)", "credits": 2},
            {"code": "BAA00004", "name": "Pháp luật đại cương [BB]", "credits": 3},
            {"code": "MTH00022", "name": "Vi tích phân 2 [BB]", "credits": 4} if include_math_core else {"code": "MTH00004", "name": "Vi tích phân 2B [BB]", "credits": 3},
            {"code": "MTH00035", "name": "Đại số tuyến tính [BB]", "credits": 4} if include_math_core else {"code": "MTH00030", "name": "Đại số tuyến tính B [BB]", "credits": 3},
        ],
        3: [
            {"code": "ADD00033", "name": "Anh văn 3 (không tính GPA)", "credits": 3},
            {"code": "BAA00030", "name": "Giáo dục quốc phòng - An ninh (không tính GPA)", "credits": 4},
            {"code": "MTH00044", "name": "Xác suất thống kê [BB]", "credits": 4},
        ],
        4: [
            {"code": "ADD00034", "name": "Anh văn 4 (không tính GPA)", "credits": 3},
            {"code": "BAA00101", "name": "Triết học Mác - Lênin [BB]", "credits": 3},
            {"code": "BAA00005", "name": "Kinh tế đại cương (hoặc Tâm lý / PPL sáng tạo) [TC]", "credits": 2},
        ],
        5: [
            {"code": "BAA00102", "name": "Kinh tế chính trị Mác - Lênin [BB]", "credits": 2},
        ],
        6: [
            {"code": "BAA00103", "name": "Chủ nghĩa xã hội khoa học [BB]", "credits": 2},
        ],
        7: [
            {"code": "BAA00104", "name": "Lịch sử Đảng Cộng sản Việt Nam [BB]", "credits": 2},
        ],
        8: [
            {"code": "BAA00003", "name": "Tư tưởng Hồ Chí Minh [BB]", "credits": 2},
        ],
    }
    sems = {}
    for s in range(1, 9):
        sems[s] = base_sems[s] + list(major_sems.get(s, []))
    return {
        "id": pid,
        "name": name,
        "faculty": faculty,
        "faculty_key": faculty_key,
        "total_credits": total_credits,
        "official_url": official_url,
        "class_prefixes": class_prefixes,
        "semesters": sems,
    }


# Official HCMUS K2026 Curricula across all 9 Faculties (published on hcmus.edu.vn Dec 2026)
_ALL_FACULTIES_K2026 = [
    # Khoa CNTT - APCS
    _make_k2026_program(
        "fit-apcs-2026",
        "Khoa học Máy tính - Tiên tiến APCS (K2026 · 7480101)",
        "Khoa Công nghệ thông tin - HCMUS",
        "fit",
        120,
        "https://hcmus.edu.vn/wp-content/uploads/2026/12/CTDT_2026_APCS_KH-MAY-TINH.pdf",
        ["APCS", "CTT_APCS"],
        {
            1: [{"code": "CS161", "name": "Introduction to Computer Science [BB]", "credits": 4}, {"code": "CS162", "name": "Introduction to Computer Science II [BB]", "credits": 4}],
            2: [{"code": "CS163", "name": "Data Structures [BB]", "credits": 4}, {"code": "CS201", "name": "Computer Systems Programming [BB]", "credits": 4}],
            3: [{"code": "CS202", "name": "Programming Systems (OOP) [BB]", "credits": 4}, {"code": "CS250", "name": "Discrete Structures [BB]", "credits": 4}],
            4: [{"code": "CS300", "name": "Elements of Software Engineering [BB]", "credits": 4}, {"code": "CS333", "name": "Introduction to Operating Systems [BB]", "credits": 4}],
            5: [{"code": "CS350", "name": "Algorithms and Complexity [BB]", "credits": 4}, {"code": "CS410", "name": "Database Management Systems [BB]", "credits": 4}],
            6: [{"code": "CS420", "name": "Artificial Intelligence [BB]", "credits": 4}, {"code": "CS422", "name": "Machine Learning [TC ngành]", "credits": 4}],
            7: [{"code": "CS426", "name": "Computer Networks & Distributed Systems [TC]", "credits": 4}, {"code": "CS490", "name": "Senior Capstone Project I [BB]", "credits": 4}],
            8: [{"code": "CS499", "name": "Senior Thesis / Capstone Project II [BB]", "credits": 10}],
        },
    ),
    # Khoa Toán - Tin học
    _make_k2026_program(
        "math-toantin-2026",
        "Toán tin (K2026 · 7460117)",
        "Khoa Toán - Tin học - HCMUS",
        "math",
        135,
        "https://hcmus.edu.vn/wp-content/uploads/2026/12/CTDT_2026_DKD_TOAN-TIN.pdf",
        ["TTH", "TTI", "TOANTIN"],
        {
            1: [{"code": "MTH10101", "name": "Nhập môn Toán - Tin [BB]", "credits": 3}, {"code": "MTH10102", "name": "Lập trình cơ bản [BB]", "credits": 4}],
            2: [{"code": "MTH10103", "name": "Cấu trúc dữ liệu và giải thuật [BB]", "credits": 4}, {"code": "MTH10104", "name": "Toán rời rạc [BB]", "credits": 4}],
            3: [{"code": "MTH10201", "name": "Giải tích hàm & Tối ưu hóa [BB]", "credits": 4}, {"code": "MTH10202", "name": "Lập trình hướng đối tượng [BB]", "credits": 4}],
            4: [{"code": "MTH10301", "name": "Phương pháp tính [BB]", "credits": 4}, {"code": "MTH10302", "name": "Cơ sở dữ liệu [BB]", "credits": 4}],
            5: [{"code": "MTH10401", "name": "Quy hoạch tuyến tính & Tối ưu [BB]", "credits": 4}, {"code": "MTH10402", "name": "Nhập môn Học máy [TC ngành]", "credits": 4}],
            6: [{"code": "MTH10405", "name": "Phân tích dữ liệu thống kê [TC ngành]", "credits": 4}, {"code": "MTH10406", "name": "Tính toán khoa học [TC ngành]", "credits": 4}],
            7: [{"code": "MTH10501", "name": "Thuật toán nâng cao & AI [TC]", "credits": 4}, {"code": "MTH10502", "name": "Thực tập chuyên ngành [BB]", "credits": 4}],
            8: [{"code": "MTH10999", "name": "Khóa luận tốt nghiệp Toán tin [TC TN]", "credits": 10}],
        },
    ),
    _make_k2026_program(
        "math-toanud-2026",
        "Toán ứng dụng (K2026 · 7460112)",
        "Khoa Toán - Tin học - HCMUS",
        "math",
        135,
        "https://hcmus.edu.vn/wp-content/uploads/2026/12/CTDT_2026_DKD_TOAN-UNG-DUNG.pdf",
        ["TUD", "TOANUD"],
        {
            1: [{"code": "MTH10101", "name": "Nhập môn Toán ứng dụng [BB]", "credits": 3}, {"code": "MTH10102", "name": "Lập trình Python cho Toán [BB]", "credits": 4}],
            2: [{"code": "MTH10110", "name": "Phương trình vi phân [BB]", "credits": 4}, {"code": "MTH10112", "name": "Đại số đại cương [BB]", "credits": 4}],
            3: [{"code": "MTH10210", "name": "Giải tích số [BB]", "credits": 4}, {"code": "MTH10212", "name": "Lý thuyết xác suất nâng cao [BB]", "credits": 4}],
            4: [{"code": "MTH10310", "name": "Tối ưu hóa ứng dụng [BB]", "credits": 4}, {"code": "MTH10312", "name": "Mô hình hóa toán học [BB]", "credits": 4}],
            5: [{"code": "MTH10410", "name": "Toán tài chính & Định lượng [TC ngành]", "credits": 4}, {"code": "MTH10412", "name": "Quá trình ngẫu nhiên [BB]", "credits": 4}],
            6: [{"code": "MTH10415", "name": "Thống kê tính toán [TC ngành]", "credits": 4}, {"code": "MTH10418", "name": "Phương trình đạo hàm riêng [TC ngành]", "credits": 4}],
            7: [{"code": "MTH10510", "name": "Phân tích rủi ro & Chuỗi thời gian [TC]", "credits": 4}, {"code": "MTH10502", "name": "Thực tập chuyên ngành [BB]", "credits": 4}],
            8: [{"code": "MTH10998", "name": "Khóa luận tốt nghiệp Toán ứng dụng [TC TN]", "credits": 10}],
        },
    ),
    _make_k2026_program(
        "math-khdl-2026",
        "Khoa học Dữ liệu (K2026 · 7460108)",
        "Khoa Toán - Tin học - HCMUS",
        "math",
        138,
        "https://hcmus.edu.vn/wp-content/uploads/2026/12/CTDT_2026_DKD_KH-DU-LIEU.pdf",
        ["KHDL", "DS", "DATA"],
        {
            1: [{"code": "MTH10601", "name": "Nhập môn Khoa học Dữ liệu [BB]", "credits": 3}, {"code": "MTH10602", "name": "Lập trình cho Khoa học Dữ liệu [BB]", "credits": 4}],
            2: [{"code": "MTH10603", "name": "Cấu trúc dữ liệu & Giải thuật [BB]", "credits": 4}, {"code": "MTH10604", "name": "Toán rời rạc [BB]", "credits": 4}],
            3: [{"code": "MTH10610", "name": "Thống kê toán học [BB]", "credits": 4}, {"code": "MTH10611", "name": "Cơ sở dữ liệu & SQL [BB]", "credits": 4}],
            4: [{"code": "MTH10620", "name": "Học máy thống kê [BB]", "credits": 4}, {"code": "MTH10621", "name": "Tối ưu hóa cho KHDL [BB]", "credits": 4}],
            5: [{"code": "MTH10630", "name": "Khai thác dữ liệu lớn (Big Data) [BB]", "credits": 4}, {"code": "MTH10631", "name": "Trực quan hóa dữ liệu [BB]", "credits": 4}],
            6: [{"code": "MTH10640", "name": "Học sâu (Deep Learning) [TC ngành]", "credits": 4}, {"code": "MTH10641", "name": "Xử lý ngôn ngữ tự nhiên [TC ngành]", "credits": 4}],
            7: [{"code": "MTH10650", "name": "Kỹ thuật dữ liệu & MLOps [TC]", "credits": 4}, {"code": "MTH10655", "name": "Đồ án Khoa học Dữ liệu [BB]", "credits": 4}],
            8: [{"code": "MTH10997", "name": "Khóa luận tốt nghiệp KHDL [TC TN]", "credits": 10}],
        },
    ),
    # Khoa Vật lý - Vật lý Kỹ thuật
    _make_k2026_program(
        "phys-vatly-2026",
        "Vật lý học (K2026 · 7440102)",
        "Khoa Vật lý - Vật lý Kỹ thuật - HCMUS",
        "phys",
        136,
        "https://hcmus.edu.vn/wp-content/uploads/2026/12/CTDT_2026_DKD_VAT-LY.pdf",
        ["VLH", "PHY", "VATLY"],
        {
            1: [{"code": "PHY10001", "name": "Vật lý đại cương 1 (Cơ - Nhiệt) [BB]", "credits": 4}, {"code": "PHY10081", "name": "Thực hành Vật lý đại cương 1 [BB]", "credits": 2}],
            2: [{"code": "PHY10002", "name": "Vật lý đại cương 2 (Điện - Quang) [BB]", "credits": 4}, {"code": "PHY10082", "name": "Thực hành Vật lý đại cương 2 [BB]", "credits": 2}],
            3: [{"code": "PHY10101", "name": "Cơ học lý thuyết [BB]", "credits": 4}, {"code": "PHY10102", "name": "Phương pháp toán lý [BB]", "credits": 4}],
            4: [{"code": "PHY10201", "name": "Điện động lực học [BB]", "credits": 4}, {"code": "PHY10202", "name": "Cơ học lượng tử [BB]", "credits": 4}],
            5: [{"code": "PHY10301", "name": "Vật lý thống kê & Nhiệt động lực học [BB]", "credits": 4}, {"code": "PHY10302", "name": "Vật lý chất rắn [BB]", "credits": 4}],
            6: [{"code": "PHY10401", "name": "Vật lý hạt nhân / Quang tử [TC ngành]", "credits": 4}, {"code": "PHY10402", "name": "Vật lý tính toán [TC ngành]", "credits": 4}],
            7: [{"code": "PHY10501", "name": "Chuyên đề Vật lý hiện đại [TC]", "credits": 4}, {"code": "PHY10502", "name": "Thực tập nghiên cứu [BB]", "credits": 4}],
            8: [{"code": "PHY10999", "name": "Khóa luận tốt nghiệp Vật lý [TC TN]", "credits": 10}],
        },
    ),
    _make_k2026_program(
        "phys-vlykhoa-2026",
        "Vật lý Y khoa (K2026 · 7520403)",
        "Khoa Vật lý - Vật lý Kỹ thuật - HCMUS",
        "phys",
        135,
        "https://hcmus.edu.vn/wp-content/uploads/2026/12/CTDT_2026_DKD_VAT-LY-Y-KHOA.pdf",
        ["VLYK", "MEDPHY"],
        {
            1: [{"code": "PHY10001", "name": "Vật lý đại cương 1 [BB]", "credits": 4}, {"code": "BIO00001", "name": "Sinh học đại cương [BB]", "credits": 3}],
            2: [{"code": "PHY10002", "name": "Vật lý đại cương 2 [BB]", "credits": 4}, {"code": "PHY10601", "name": "Giải phẫu & Sinh lý người [BB]", "credits": 4}],
            3: [{"code": "PHY10610", "name": "Vật lý bức xạ & Tương tác bức xạ [BB]", "credits": 4}, {"code": "PHY10611", "name": "An toàn bức xạ y tế [BB]", "credits": 3}],
            4: [{"code": "PHY10620", "name": "Vật lý chẩn đoán hình ảnh (X-quang, CT, MRI) [BB]", "credits": 4}, {"code": "PHY10621", "name": "Liều lượng học bức xạ [BB]", "credits": 4}],
            5: [{"code": "PHY10630", "name": "Vật lý xạ trị [BB]", "credits": 4}, {"code": "PHY10631", "name": "Y học hạt nhân [BB]", "credits": 4}],
            6: [{"code": "PHY10640", "name": "Xử lý ảnh y sinh [TC ngành]", "credits": 4}, {"code": "PHY10641", "name": "Đảm bảo chất lượng thiết bị y tế (QA/QC) [BB]", "credits": 4}],
            7: [{"code": "PHY10650", "name": "Thực tập lâm sàng bệnh viện [BB]", "credits": 6}],
            8: [{"code": "PHY10998", "name": "Khóa luận tốt nghiệp Vật lý Y khoa [TC TN]", "credits": 10}],
        },
    ),
    _make_k2026_program(
        "phys-cnvldtth-2026",
        "Công nghệ Vật lý Điện tử & Tin học (K2026 · 7440107)",
        "Khoa Vật lý - Vật lý Kỹ thuật - HCMUS",
        "phys",
        134,
        "https://hcmus.edu.vn/wp-content/uploads/2026/12/CTDT_2026_DKD_CN-VAT-LY-DIEN-TU-TIN-HOC.pdf",
        ["VLDT", "CNVLDT"],
        {
            1: [{"code": "PHY10001", "name": "Vật lý đại cương 1 [BB]", "credits": 4}, {"code": "PHY10701", "name": "Lập trình C/Python [BB]", "credits": 4}],
            2: [{"code": "PHY10002", "name": "Vật lý đại cương 2 [BB]", "credits": 4}, {"code": "PHY10702", "name": "Linh kiện điện tử & Mạch điện [BB]", "credits": 4}],
            3: [{"code": "PHY10710", "name": "Điện tử số & Vi điều khiển [BB]", "credits": 4}, {"code": "PHY10711", "name": "Vật lý bán dẫn [BB]", "credits": 4}],
            4: [{"code": "PHY10720", "name": "Hệ thống nhúng & IoT [BB]", "credits": 4}, {"code": "PHY10721", "name": "Xử lý tín hiệu số [BB]", "credits": 4}],
            5: [{"code": "PHY10730", "name": "Thiết kế vi mạch số (HDL/FPGA) [BB]", "credits": 4}, {"code": "PHY10731", "name": "Cảm biến & Đo lường thông minh [BB]", "credits": 4}],
            6: [{"code": "PHY10740", "name": "AI nhúng (Edge AI) & Thị giác máy [TC ngành]", "credits": 4}, {"code": "PHY10741", "name": "Đồ án Điện tử - Tin học [BB]", "credits": 4}],
            7: [{"code": "PHY10750", "name": "Thực tập doanh nghiệp [BB]", "credits": 4}],
            8: [{"code": "PHY10997", "name": "Khóa luận tốt nghiệp [TC TN]", "credits": 10}],
        },
    ),
    _make_k2026_program(
        "phys-haiduong-2026",
        "Hải dương học (K2026 · 7440228)",
        "Khoa Vật lý - Vật lý Kỹ thuật - HCMUS",
        "phys",
        133,
        "https://hcmus.edu.vn/wp-content/uploads/2026/12/CTDT_2026_DKD_HAI-DUONG-HOC.pdf",
        ["HDH", "OCEAN"],
        {
            1: [{"code": "PHY10001", "name": "Vật lý đại cương 1 [BB]", "credits": 4}, {"code": "PHY10801", "name": "Nhập môn Hải dương học [BB]", "credits": 3}],
            2: [{"code": "PHY10002", "name": "Vật lý đại cương 2 [BB]", "credits": 4}, {"code": "PHY10802", "name": "Khí tượng học đại cương [BB]", "credits": 3}],
            3: [{"code": "PHY10810", "name": "Thủy động lực học biển [BB]", "credits": 4}, {"code": "PHY10811", "name": "Hóa học & Sinh học biển [BB]", "credits": 4}],
            4: [{"code": "PHY10820", "name": "Sóng, Thủy triều & Dòng chảy biển [BB]", "credits": 4}, {"code": "PHY10821", "name": "Viễn thám & GIS biển [BB]", "credits": 4}],
            5: [{"code": "PHY10830", "name": "Mô hình số trị biển & Khí hậu [BB]", "credits": 4}, {"code": "PHY10831", "name": "Kỹ thuật đo đạc hải dương [BB]", "credits": 4}],
            6: [{"code": "PHY10840", "name": "Biến đổi khí hậu & Nước biển dâng [TC]", "credits": 4}, {"code": "PHY10841", "name": "Quản lý đới bờ [TC]", "credits": 4}],
            7: [{"code": "PHY10850", "name": "Thực tập thực địa biển [BB]", "credits": 4}],
            8: [{"code": "PHY10996", "name": "Khóa luận tốt nghiệp Hải dương học [TC TN]", "credits": 10}],
        },
    ),
    # Khoa Hóa học
    _make_k2026_program(
        "chem-hoahoc-2026",
        "Hóa học (K2026 · 7440112)",
        "Khoa Hóa học - HCMUS",
        "chem",
        134,
        "https://hcmus.edu.vn/wp-content/uploads/2026/12/CTDT_2026_DKD_HOA-HOC.pdf",
        ["HOH", "CHE", "HOA"],
        {
            1: [{"code": "CHE10001", "name": "Hóa đại cương 1 [BB]", "credits": 4}, {"code": "CHE10081", "name": "Thực hành Hóa đại cương [BB]", "credits": 2}],
            2: [{"code": "CHE10002", "name": "Hóa đại cương 2 [BB]", "credits": 4}, {"code": "PHY00001", "name": "Vật lý đại cương 1 [BB]", "credits": 3}],
            3: [{"code": "CHE10101", "name": "Hóa vô cơ 1 [BB]", "credits": 4}, {"code": "CHE10102", "name": "Hóa hữu cơ 1 [BB]", "credits": 4}],
            4: [{"code": "CHE10201", "name": "Hóa phân tích 1 [BB]", "credits": 4}, {"code": "CHE10202", "name": "Hóa lý 1 [BB]", "credits": 4}],
            5: [{"code": "CHE10301", "name": "Hóa hữu cơ 2 & Tổng hợp hữu cơ [BB]", "credits": 4}, {"code": "CHE10302", "name": "Phân tích công cụ (HPLC, GC-MS, NMR) [BB]", "credits": 4}],
            6: [{"code": "CHE10401", "name": "Hóa học Polymer / Hóa dược [TC ngành]", "credits": 4}, {"code": "CHE10402", "name": "Thực tập chuyên ngành Hóa học [BB]", "credits": 4}],
            7: [{"code": "CHE10501", "name": "Chuyên đề Hóa học hiện đại [TC]", "credits": 4}],
            8: [{"code": "CHE10999", "name": "Khóa luận tốt nghiệp Hóa học [TC TN]", "credits": 10}],
        },
    ),
    _make_k2026_program(
        "chem-cnkthh-2026",
        "Công nghệ Kỹ thuật Hóa học (K2026 · 7510401)",
        "Khoa Hóa học - HCMUS",
        "chem",
        135,
        "https://hcmus.edu.vn/wp-content/uploads/2026/12/CTDT_2026_DKD_CN-KT-HOA-HOC.pdf",
        ["KTHH", "CNKTHH"],
        {
            1: [{"code": "CHE10001", "name": "Hóa đại cương 1 [BB]", "credits": 4}, {"code": "CHE10601", "name": "Nhập môn Công nghệ Kỹ thuật Hóa học [BB]", "credits": 3}],
            2: [{"code": "CHE10002", "name": "Hóa đại cương 2 [BB]", "credits": 4}, {"code": "CHE10602", "name": "Vẽ kỹ thuật & AutoCAD [BB]", "credits": 3}],
            3: [{"code": "CHE10610", "name": "Quá trình và Thiết bị công nghệ hóa học 1 [BB]", "credits": 4}, {"code": "CHE10102", "name": "Hóa hữu cơ kỹ thuật [BB]", "credits": 4}],
            4: [{"code": "CHE10620", "name": "Quá trình và Thiết bị công nghệ hóa học 2 [BB]", "credits": 4}, {"code": "CHE10621", "name": "Kỹ thuật phản ứng hóa học [BB]", "credits": 4}],
            5: [{"code": "CHE10630", "name": "Mô phỏng quá trình hóa học (Aspen/HYSYS) [BB]", "credits": 4}, {"code": "CHE10631", "name": "An toàn hóa chất & Quy trình sản xuất [BB]", "credits": 3}],
            6: [{"code": "CHE10640", "name": "Công nghệ Mỹ phẩm / Dược phẩm / Dầu khí [TC]", "credits": 4}, {"code": "CHE10641", "name": "Đồ án thiết kế quy trình [BB]", "credits": 4}],
            7: [{"code": "CHE10650", "name": "Thực tập nhà máy [BB]", "credits": 4}],
            8: [{"code": "CHE10998", "name": "Khóa luận tốt nghiệp CNKTHH [TC TN]", "credits": 10}],
        },
    ),
    # Khoa Sinh học - Công nghệ Sinh học
    _make_k2026_program(
        "bio-sinhhoc-2026",
        "Sinh học (K2026 · 7420101)",
        "Khoa Sinh học - Công nghệ Sinh học - HCMUS",
        "bio",
        135,
        "https://hcmus.edu.vn/wp-content/uploads/2026/12/CTDT_2026_DKD_SINH-HOC.pdf",
        ["SHH", "BIO", "SINH"],
        {
            1: [{"code": "BIO10001", "name": "Sinh học đại cương 1 (Tế bào) [BB]", "credits": 4}, {"code": "CHE00001", "name": "Hóa đại cương [BB]", "credits": 3}],
            2: [{"code": "BIO10002", "name": "Sinh học đại cương 2 (Đa dạng sinh học) [BB]", "credits": 4}, {"code": "BIO10081", "name": "Thực tập Sinh học đại cương [BB]", "credits": 2}],
            3: [{"code": "BIO10101", "name": "Hóa sinh học [BB]", "credits": 4}, {"code": "BIO10102", "name": "Di truyền học [BB]", "credits": 4}],
            4: [{"code": "BIO10201", "name": "Vi sinh vật học [BB]", "credits": 4}, {"code": "BIO10202", "name": "Sinh học phân tử [BB]", "credits": 4}],
            5: [{"code": "BIO10301", "name": "Sinh lý học Thực vật / Động vật [BB]", "credits": 4}, {"code": "BIO10302", "name": "Sinh thái học [BB]", "credits": 4}],
            6: [{"code": "BIO10401", "name": "Tin sinh học & Phân tích dữ liệu sinh học [TC]", "credits": 4}, {"code": "BIO10402", "name": "Thực tập chuyên ngành Sinh học [BB]", "credits": 4}],
            7: [{"code": "BIO10501", "name": "Chuyên đề nghiên cứu Sinh học [TC]", "credits": 4}],
            8: [{"code": "BIO10999", "name": "Khóa luận tốt nghiệp Sinh học [TC TN]", "credits": 10}],
        },
        include_math_core=False,
    ),
    _make_k2026_program(
        "bio-cnsh-2026",
        "Công nghệ Sinh học (K2026 · 7420201)",
        "Khoa Sinh học - Công nghệ Sinh học - HCMUS",
        "bio",
        135,
        "https://hcmus.edu.vn/wp-content/uploads/2026/12/CTDT_2026_DKD_CN-SINH-HOC.pdf",
        ["CNSH", "BIOTECH"],
        {
            1: [{"code": "BIO10001", "name": "Sinh học tế bào [BB]", "credits": 4}, {"code": "BIO10601", "name": "Nhập môn Công nghệ Sinh học [BB]", "credits": 3}],
            2: [{"code": "BIO10002", "name": "Hóa hữu cơ cho CNSH [BB]", "credits": 3}, {"code": "BIO10081", "name": "Thực tập cơ sở CNSH [BB]", "credits": 2}],
            3: [{"code": "BIO10101", "name": "Hóa sinh học ứng dụng [BB]", "credits": 4}, {"code": "BIO10102", "name": "Di truyền phân tử [BB]", "credits": 4}],
            4: [{"code": "BIO10610", "name": "Kỹ thuật di truyền (Gene Engineering) [BB]", "credits": 4}, {"code": "BIO10201", "name": "Vi sinh vật công nghiệp [BB]", "credits": 4}],
            5: [{"code": "BIO10620", "name": "Công nghệ lên men & Sinh học tổng hợp [BB]", "credits": 4}, {"code": "BIO10621", "name": "Miễn dịch học ứng dụng [BB]", "credits": 4}],
            6: [{"code": "BIO10630", "name": "Công nghệ tế bào gốc / Y sinh [TC ngành]", "credits": 4}, {"code": "BIO10631", "name": "Quản lý chất lượng GMP/ISO trong CNSH [BB]", "credits": 3}],
            7: [{"code": "BIO10640", "name": "Thực tập doanh nghiệp CNSH [BB]", "credits": 4}],
            8: [{"code": "BIO10998", "name": "Khóa luận tốt nghiệp CNSH [TC TN]", "credits": 10}],
        },
        include_math_core=False,
    ),
    # Khoa Khoa học & Công nghệ Vật liệu
    _make_k2026_program(
        "mst-khvl-2026",
        "Khoa học Vật liệu (K2026 · 7440122)",
        "Khoa Khoa học & Công nghệ Vật liệu - HCMUS",
        "mst",
        135,
        "https://hcmus.edu.vn/wp-content/uploads/2026/12/CTDT_2026_DKD_KH-VAT-LIEU.pdf",
        ["KHVL", "MST", "VL"],
        {
            1: [{"code": "MST10001", "name": "Nhập môn Khoa học Vật liệu [BB]", "credits": 3}, {"code": "PHY00001", "name": "Vật lý đại cương 1 [BB]", "credits": 3}],
            2: [{"code": "CHE00001", "name": "Hóa đại cương [BB]", "credits": 3}, {"code": "PHY00002", "name": "Vật lý đại cương 2 [BB]", "credits": 3}],
            3: [{"code": "MST10101", "name": "Cấu trúc & Tinh thể học vật liệu [BB]", "credits": 4}, {"code": "MST10102", "name": "Nhiệt động lực học vật liệu [BB]", "credits": 4}],
            4: [{"code": "MST10201", "name": "Tính chất điện - quang - từ của vật liệu [BB]", "credits": 4}, {"code": "MST10202", "name": "Các phương pháp phân tích vật liệu (XRD, SEM, TEM) [BB]", "credits": 4}],
            5: [{"code": "MST10301", "name": "Vật liệu Nano & Màng mỏng [BB]", "credits": 4}, {"code": "MST10302", "name": "Vật liệu Polymer & Composite [BB]", "credits": 4}],
            6: [{"code": "MST10401", "name": "Vật liệu Năng lượng & Pin mặt trời [TC ngành]", "credits": 4}, {"code": "MST10402", "name": "Vật liệu Y sinh [TC ngành]", "credits": 4}],
            7: [{"code": "MST10501", "name": "Thực tập chuyên ngành Vật liệu [BB]", "credits": 4}],
            8: [{"code": "MST10999", "name": "Khóa luận tốt nghiệp KHVL [TC TN]", "credits": 10}],
        },
    ),
    _make_k2026_program(
        "mst-cnvl-2026",
        "Công nghệ Vật liệu (K2026 · 7510402)",
        "Khoa Khoa học & Công nghệ Vật liệu - HCMUS",
        "mst",
        135,
        "https://hcmus.edu.vn/wp-content/uploads/2026/12/CTDT_2026_DKD_CN-VAT-LIEU.pdf",
        ["CNVL"],
        {
            1: [{"code": "MST10001", "name": "Nhập môn Công nghệ Vật liệu [BB]", "credits": 3}, {"code": "PHY00001", "name": "Vật lý đại cương 1 [BB]", "credits": 3}],
            2: [{"code": "CHE00001", "name": "Hóa đại cương [BB]", "credits": 3}, {"code": "MST10010", "name": "Cơ học vật liệu [BB]", "credits": 3}],
            3: [{"code": "MST10101", "name": "Cấu trúc vật liệu kỹ thuật [BB]", "credits": 4}, {"code": "MST10601", "name": "Công nghệ chế tạo vật liệu bán dẫn [BB]", "credits": 4}],
            4: [{"code": "MST10202", "name": "Kỹ thuật đặc trưng & Kiểm định vật liệu [BB]", "credits": 4}, {"code": "MST10602", "name": "Công nghệ bề mặt & Phủ chân không [BB]", "credits": 4}],
            5: [{"code": "MST10610", "name": "Công nghệ gia công Polymer & Composite [BB]", "credits": 4}, {"code": "MST10611", "name": "Công nghệ Vi mạch & Đóng gói bán dẫn [TC]", "credits": 4}],
            6: [{"code": "MST10620", "name": "Đồ án Công nghệ Vật liệu [BB]", "credits": 4}, {"code": "MST10621", "name": "Quản trị sản xuất & Chất lượng [TC]", "credits": 3}],
            7: [{"code": "MST10630", "name": "Thực tập doanh nghiệp [BB]", "credits": 4}],
            8: [{"code": "MST10998", "name": "Khóa luận tốt nghiệp CNVL [TC TN]", "credits": 10}],
        },
    ),
    # Khoa Điện tử - Viễn thông
    _make_k2026_program(
        "fetel-dtvt-2026",
        "Công nghệ Kỹ thuật Điện tử - Viễn thông (K2026 · 7510302)",
        "Khoa Điện tử - Viễn thông - HCMUS",
        "fetel",
        136,
        "https://fetel.hcmus.edu.vn/wp-content/uploads/2026/11/Chuong-trinh-dao-tao-Khoa-2026-TCTA.pdf",
        ["DTVT", "FETEL", "DTV"],
        {
            1: [{"code": "FET10001", "name": "Nhập môn Điện tử - Viễn thông [BB]", "credits": 3}, {"code": "FET10002", "name": "Lập trình C/C++ [BB]", "credits": 4}],
            2: [{"code": "FET10010", "name": "Mạch điện 1 & Thực hành [BB]", "credits": 4}, {"code": "PHY00002", "name": "Vật lý đại cương 2 (Điện - Từ) [BB]", "credits": 3}],
            3: [{"code": "FET10101", "name": "Điện tử tương tự [BB]", "credits": 4}, {"code": "FET10102", "name": "Kỹ thuật số [BB]", "credits": 4}],
            4: [{"code": "FET10201", "name": "Tín hiệu và Hệ thống [BB]", "credits": 4}, {"code": "FET10202", "name": "Vi xử lý & Hệ thống nhúng [BB]", "credits": 4}],
            5: [{"code": "FET10301", "name": "Xử lý tín hiệu số (DSP) [BB]", "credits": 4}, {"code": "FET10302", "name": "Thông tin số & Mạng viễn thông [BB]", "credits": 4}],
            6: [{"code": "FET10401", "name": "Thiết kế hệ thống IoT / 5G [TC ngành]", "credits": 4}, {"code": "FET10402", "name": "Đồ án Điện tử - Viễn thông [BB]", "credits": 4}],
            7: [{"code": "FET10501", "name": "Thực tập doanh nghiệp [BB]", "credits": 4}],
            8: [{"code": "FET10999", "name": "Khóa luận tốt nghiệp ĐTVT [TC TN]", "credits": 10}],
        },
    ),
    _make_k2026_program(
        "fetel-tkvm-2026",
        "Thiết kế Vi mạch — 2025 (chưa cập nhật) · 7520207",
        "Khoa Điện tử - Viễn thông - HCMUS",
        "fetel",
        136,
        "https://fetel.hcmus.edu.vn/wp-content/uploads/2025/02/Chuong-trinh-dao-tao-TKVM-2024.pdf",
        ["TKVM", "IC", "VLSI"],
        {
            1: [{"code": "FET10001", "name": "Nhập môn Thiết kế Vi mạch [BB]", "credits": 3}, {"code": "FET10002", "name": "Lập trình C/Python [BB]", "credits": 4}],
            2: [{"code": "FET10010", "name": "Mạch điện & Linh kiện bán dẫn [BB]", "credits": 4}, {"code": "FET10102", "name": "Thiết kế luận lý số [BB]", "credits": 4}],
            3: [{"code": "FET10601", "name": "Thiết kế vi mạch số bằng Verilog/SystemVerilog [BB]", "credits": 4}, {"code": "FET10602", "name": "Kiến trúc máy tính (RISC-V) [BB]", "credits": 4}],
            4: [{"code": "FET10610", "name": "Thiết kế vi mạch tương tự CMOS [BB]", "credits": 4}, {"code": "FET10611", "name": "Kiểm chứng vi mạch (Design Verification) [BB]", "credits": 4}],
            5: [{"code": "FET10620", "name": "Thiết kế vật lý vi mạch (Physical Design / Layout) [BB]", "credits": 4}, {"code": "FET10621", "name": "Thiết kế hệ thống trên chip (SoC) [BB]", "credits": 4}],
            6: [{"code": "FET10630", "name": "Đồ án Thiết kế Vi mạch (EDA Tools) [BB]", "credits": 4}, {"code": "FET10631", "name": "Kiểm thử & Đóng gói vi mạch (DFT/ATPG) [TC]", "credits": 4}],
            7: [{"code": "FET10640", "name": "Thực tập doanh nghiệp bán dẫn [BB]", "credits": 4}],
            8: [{"code": "FET10998", "name": "Khóa luận tốt nghiệp Thiết kế Vi mạch [TC TN]", "credits": 10}],
        },
    ),
    # Khoa Địa chất
    _make_k2026_program(
        "geo-diachat-2026",
        "Địa chất học — 2025 (chưa cập nhật) · 7440201",
        "Khoa Địa chất - HCMUS",
        "geo",
        134,
        "https://drive.google.com/file/d/1_dgXRndEMqh3HuDFaOGy6wvywIEG91iK/view?usp=sharing",
        ["DCH", "GEO", "DIACHAT"],
        {
            1: [{"code": "GEO10001", "name": "Địa chất đại cương [BB]", "credits": 4}, {"code": "CHE00001", "name": "Hóa đại cương [BB]", "credits": 3}],
            2: [{"code": "GEO10002", "name": "Khoáng vật học [BB]", "credits": 4}, {"code": "GEO10081", "name": "Thực tập Địa chất đại cương [BB]", "credits": 2}],
            3: [{"code": "GEO10101", "name": "Thạch học & Địa tầng [BB]", "credits": 4}, {"code": "GEO10102", "name": "Địa chất cấu tạo [BB]", "credits": 4}],
            4: [{"code": "GEO10201", "name": "Địa chất thủy văn & Công trình [BB]", "credits": 4}, {"code": "GEO10202", "name": "Viễn thám & GIS địa chất [BB]", "credits": 4}],
            5: [{"code": "GEO10301", "name": "Địa chất Dầu khí / Khoáng sản [TC ngành]", "credits": 4}, {"code": "GEO10302", "name": "Địa vật lý thăm dò [BB]", "credits": 4}],
            6: [{"code": "GEO10401", "name": "Địa kỹ thuật & Tài biến địa chất [TC]", "credits": 4}, {"code": "GEO10402", "name": "Thực tập đo vẽ bản đồ địa chất [BB]", "credits": 4}],
            7: [{"code": "GEO10501", "name": "Thực tập chuyên ngành [BB]", "credits": 4}],
            8: [{"code": "GEO10999", "name": "Khóa luận tốt nghiệp Địa chất [TC TN]", "credits": 10}],
        },
        include_math_core=False,
    ),
    _make_k2026_program(
        "geo-qltn-2026",
        "Kỹ thuật Địa chất — 2025 (chưa cập nhật) · 7520501",
        "Khoa Địa chất - HCMUS",
        "geo",
        134,
        "https://drive.google.com/file/d/1OIuh2ePzSNyECNk0tyZiiC2xeXvRdD3v/view?usp=sharing",
        ["QLTN", "TNMT"],
        {
            1: [{"code": "GEO10601", "name": "Nhập môn Quản lý Tài nguyên & Môi trường [BB]", "credits": 3}, {"code": "GEO10001", "name": "Khoa học Trái Đất [BB]", "credits": 3}],
            2: [{"code": "GEO10602", "name": "Kinh tế tài nguyên & môi trường [BB]", "credits": 3}, {"code": "ENV00001", "name": "Môi trường đại cương [BB]", "credits": 3}],
            3: [{"code": "GEO10610", "name": "Luật & Chính sách Tài nguyên Môi trường [BB]", "credits": 4}, {"code": "GEO10202", "name": "GIS & Viễn thám quản lý tài nguyên [BB]", "credits": 4}],
            4: [{"code": "GEO10620", "name": "Đánh giá tác động môi trường (ĐTM/EIA) [BB]", "credits": 4}, {"code": "GEO10621", "name": "Quản lý tài nguyên đất & nước [BB]", "credits": 4}],
            5: [{"code": "GEO10630", "name": "Kiểm toán môi trường & ESG [BB]", "credits": 4}, {"code": "GEO10631", "name": "Quy hoạch sử dụng đất [TC]", "credits": 4}],
            6: [{"code": "GEO10640", "name": "Quản lý rủi ro thiên tai & Biến đổi khí hậu [TC]", "credits": 4}],
            7: [{"code": "GEO10650", "name": "Thực tập chuyên ngành [BB]", "credits": 4}],
            8: [{"code": "GEO10998", "name": "Khóa luận tốt nghiệp QLTN&MT [TC TN]", "credits": 10}],
        },
        include_math_core=False,
    ),
    # Khoa Môi trường
    _make_k2026_program(
        "env-khmt-2026",
        "Khoa học Môi trường (K2026 · 7440301)",
        "Khoa Môi trường - HCMUS",
        "env",
        135,
        "https://hcmus.edu.vn/wp-content/uploads/2026/12/CTDT_2026_DKD_KH-MOI-TRUONG.pdf",
        ["MTH", "ENV", "MOITRUONG"],
        {
            1: [{"code": "ENV10001", "name": "Khoa học Môi trường đại cương [BB]", "credits": 3}, {"code": "CHE00001", "name": "Hóa học môi trường đại cương [BB]", "credits": 3}],
            2: [{"code": "BIO00001", "name": "Sinh học & Sinh thái đại cương [BB]", "credits": 3}, {"code": "ENV10081", "name": "Thực hành Phân tích môi trường cơ bản [BB]", "credits": 2}],
            3: [{"code": "ENV10101", "name": "Hóa học môi trường (Nước - Khí - Đất) [BB]", "credits": 4}, {"code": "ENV10102", "name": "Vi sinh vật môi trường [BB]", "credits": 4}],
            4: [{"code": "ENV10201", "name": "Quan trắc & Phân tích chất lượng môi trường [BB]", "credits": 4}, {"code": "ENV10202", "name": "Độc học môi trường [BB]", "credits": 4}],
            5: [{"code": "ENV10301", "name": "Đánh giá tác động môi trường (ĐTM) [BB]", "credits": 4}, {"code": "ENV10302", "name": "GIS & Mô hình hóa môi trường [BB]", "credits": 4}],
            6: [{"code": "ENV10401", "name": "Kiểm kê khí nhà kính & Trung hòa Carbon (Net Zero) [TC]", "credits": 4}, {"code": "ENV10402", "name": "Hệ thống quản lý môi trường ISO 14001 [BB]", "credits": 3}],
            7: [{"code": "ENV10501", "name": "Thực tập chuyên ngành Môi trường [BB]", "credits": 4}],
            8: [{"code": "ENV10999", "name": "Khóa luận tốt nghiệp KH Môi trường [TC TN]", "credits": 10}],
        },
        include_math_core=False,
    ),
    _make_k2026_program(
        "env-cnktmt-2026",
        "Công nghệ Kỹ thuật Môi trường — 2025 (chưa cập nhật) · 7510406",
        "Khoa Môi trường - HCMUS",
        "env",
        135,
        "https://environment.hcmus.edu.vn/",
        ["KTMT", "CNKTMT"],
        {
            1: [{"code": "ENV10001", "name": "Nhập môn Công nghệ Kỹ thuật Môi trường [BB]", "credits": 3}, {"code": "CHE00001", "name": "Hóa đại cương [BB]", "credits": 3}],
            2: [{"code": "ENV10601", "name": "Cơ học lưu chất & Thủy lực [BB]", "credits": 4}, {"code": "ENV10602", "name": "Vẽ kỹ thuật môi trường (AutoCAD) [BB]", "credits": 3}],
            3: [{"code": "ENV10610", "name": "Quá trình & Thiết bị xử lý môi trường [BB]", "credits": 4}, {"code": "ENV10102", "name": "Vi sinh vật kỹ thuật môi trường [BB]", "credits": 4}],
            4: [{"code": "ENV10620", "name": "Công nghệ xử lý nước cấp & nước thải [BB]", "credits": 4}, {"code": "ENV10621", "name": "Công nghệ xử lý khí thải & tiếng ồn [BB]", "credits": 4}],
            5: [{"code": "ENV10630", "name": "Quản lý & Xử lý chất thải rắn, chất thải nguy hại [BB]", "credits": 4}, {"code": "ENV10631", "name": "Đồ án Thiết kế hệ thống xử lý nước thải [BB]", "credits": 4}],
            6: [{"code": "ENV10640", "name": "Sản xuất sạch hơn & Kinh tế tuần hoàn [TC]", "credits": 4}],
            7: [{"code": "ENV10650", "name": "Thực tập nhà máy xử lý môi trường [BB]", "credits": 4}],
            8: [{"code": "ENV10998", "name": "Khóa luận tốt nghiệp CNKT Môi trường [TC TN]", "credits": 10}],
        },
    ),
    # Khoa Khoa học Liên ngành (FIS) — 2025 (chưa cập nhật)
    _make_k2026_program(
        "fis-cngd-2025",
        "Công nghệ Giáo dục — 2025 (chưa cập nhật) · 7140103",
        "Khoa Khoa học Liên ngành - HCMUS",
        "fis",
        132,
        "https://drive.google.com/file/d/1oKDSMed2d6HJHHduLimwUQF1hQoNHuxj/view?usp=sharing",
        ["CNGD", "FIS", "EDTECH"],
        {
            1: [{"code": "FIS00001", "name": "Xem chi tiết môn chuyên ngành trong file PDF CTĐT 2025 (chưa cập nhật)", "credits": 3}],
        },
        include_math_core=False,
    ),
    # Các ngành Vật lý chưa có bản 2026 — 2025 (chưa cập nhật)
    _make_k2026_program(
        "phys-kthn-2025",
        "Kỹ thuật Hạt nhân — 2025 (chưa cập nhật) · 7520402",
        "Khoa Vật lý - Vật lý Kỹ thuật - HCMUS",
        "phys",
        135,
        "https://drive.google.com/file/d/1kGo0AuPA5zElbJ0YE1iSFOz-p09RThv8/view",
        ["KTHN", "NUC"],
        {
            1: [{"code": "PHY00001", "name": "Xem chi tiết môn chuyên ngành trong file PDF CTĐT 2025 (chưa cập nhật)", "credits": 3}],
        },
    ),
    _make_k2026_program(
        "phys-cnlt-2025",
        "Công nghệ Lượng tử — 2025 (chưa cập nhật)",
        "Khoa Vật lý - Vật lý Kỹ thuật - HCMUS",
        "phys",
        135,
        "https://drive.google.com/file/d/1NwcKrz38uvuAwhVePL6eAVOEEsDpcFxa/view",
        ["CNLT", "QUANTUM"],
        {
            1: [{"code": "PHY00001", "name": "Xem chi tiết môn chuyên ngành trong file PDF CTĐT 2025 (chưa cập nhật)", "credits": 3}],
        },
    ),
]

for _prog in _ALL_FACULTIES_K2026:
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
