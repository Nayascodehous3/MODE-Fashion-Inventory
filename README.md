
# MODE. | Fashion Inventory Management System

*Where Fashion Meets Technology.*

![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-000000?style=for-the-badge&logo=flask&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Tests](https://img.shields.io/badge/Tests-17%20Passed-2EA44F?style=for-the-badge)
![Fashion Tech](https://img.shields.io/badge/Fashion%20Tech-MODE-D9B4C5?style=for-the-badge)

## Project Overview

MODE is a full-stack fashion inventory management system designed to help fashion retailers, boutiques, and inventory managers organize products, monitor stock levels, and make informed inventory decisions.

Combining fashion-inspired interface design with backend engineering, MODE demonstrates my ability to develop, test, debug, and secure database-driven web applications.

## Key Features

- Fashion-inspired inventory dashboard
- Product creation, editing, and deletion
- Inventory tracking
- Product categorization
- SKU management
- Product search and filtering
- Low-stock monitoring
- Automated restock reminders
- Inventory valuation
- PostgreSQL database integration
- Backend input validation
- Automated API testing

## Dashboard

The MODE dashboard provides a centralized overview of:

- Total products
- Total available stock
- Low-stock products
- Total inventory value
- Restock reminders

The interface features a minimalist black, white, and blush-pink visual identity inspired by modern fashion retail platforms.

## Technology Stack

| Category | Technology |
|---|---|
| Frontend | HTML5, CSS3, JavaScript |
| Backend | Python, Flask |
| Database | PostgreSQL |
| Database Driver | Psycopg |
| Testing | Pytest |
| Configuration | Python-dotenv |
| Version Control | Git and GitHub |
| Development | Visual Studio Code |

## System Architecture

```mermaid
flowchart TD
    A[Inventory Manager] --> B[MODE Web Interface]
    B --> C[JavaScript]
    C --> D[Flask REST API]
    D --> E[Input Validation]
    E --> F[(PostgreSQL Database)]
    F --> D
    D --> C
    C --> G[Inventory Dashboard]
    C --> H[Restock Reminders]
```

## Automated Testing

MODE includes 17 automated tests covering application functionality, database connectivity, API operations, and input validation.

### Latest Test Results

| Metric | Result |
|---|---|
| Total Tests | 17 |
| Passed | 17 |
| Failed | 0 |
| Pass Rate | 100% |
| Execution Time | 6.79 seconds |
| Test Date | December 10, 2026 |

### Test Coverage Areas

| Test | Result |
|---|---|
| Application health | Passed |
| Database connectivity | Passed |
| Retrieve products | Passed |
| Retrieve categories | Passed |
| Dashboard data | Passed |
| Add product | Passed |
| Update product | Passed |
| Duplicate SKU validation | Passed |
| Negative stock validation | Passed |
| Negative price validation | Passed |
| Missing field validation | Passed |
| Delete product | Passed |
| Product name length validation | Passed |
| SKU length validation | Passed |
| Decimal stock validation | Passed |
| Price precision validation | Passed |
| Description length validation | Passed |

## Database Engineering

The project includes SQL scripts for database configuration and management.

- Database schema
- Sample inventory data
- Database queries
- Database indexes
- Database permissions

## Security Practices

- Environment-based database credentials
- Restricted database account configuration
- Backend input validation
- Duplicate SKU prevention
- Flask debug mode disabled
- Sensitive configuration files excluded from Git
- Database permission management

## Project Structure

```text
MODE-Fashion-Inventory/
├── database/
│   ├── indexes.sql
│   ├── permissions.sql
│   ├── queries.sql
│   ├── schema.sql
│   └── seed.sql
├── app.py
├── index.html
├── script.js
├── style.css
├── test_app.py
├── requirements.txt
├── .env.example
├── .gitignore
└── README.md
```

## Installation

### Prerequisites

- Python 3
- PostgreSQL
- Git

### Clone the Repository

```bash
git clone https://github.com/Nayascodehous3/MODE-Fashion-Inventory.git
cd MODE-Fashion-Inventory
```

### Create a Virtual Environment

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

### Install Dependencies

```bash
pip install -r requirements.txt
```

### Configure the Database

Create a local PostgreSQL database and review the SQL scripts in the database directory.

Apply the schema, indexes, and appropriate database permissions. Sample inventory data can be imported for demonstration purposes.

Create a local `.env` file using `.env.example` as a template and configure your PostgreSQL credentials.

Never commit private database credentials.

### Run the Application

```bash
python app.py
```

Open:

http://127.0.0.1:5000

### Run Automated Tests

Configure an isolated test database before running tests that create, update, or delete records.

```bash
python -m pytest test_app.py -v
```

## Skills Demonstrated

- Full-stack software development
- REST API development
- Software quality assurance
- Automated testing
- Application debugging
- Database engineering
- SQL development
- Inventory management systems
- Application security
- User interface design
- Fashion technology

## Future Enhancements

- Barcode scanning
- Supplier management
- Purchase order tracking
- Advanced sales analytics
- Inventory forecasting
- Multi-location inventory management
- User authentication and access control
- Cloud deployment
- Expanded frontend testing

## Project Status

Functional local portfolio prototype with 17 passing automated backend tests. Further frontend verification and production deployment improvements are planned.

## Developer

**Anaya Efferson**

Computer Science | Morgan State University

Interests: Fashion Technology, Software Engineering, Quality Assurance, Application Support, and Technical Product Management.

- [GitHub](https://github.com/Nayascodehous3)
- [LinkedIn](https://www.linkedin.com/in/anayaefferson/)
- Email: nayascodehous3@gmail.com

---

**MODE. — Where Fashion Meets Technology.**

Designed and developed by Anaya Efferson.
