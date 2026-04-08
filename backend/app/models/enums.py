import enum


class UserStatus(str, enum.Enum):
    PENDING = "PENDING"
    ACTIVE = "ACTIVE"
    REJECTED = "REJECTED"
    BANNED = "BANNED"


class CompanyStatus(str, enum.Enum):
    PENDING = "PENDING"
    ACTIVE = "ACTIVE"
    REJECTED = "REJECTED"
    BANNED = "BANNED"


class JobStatus(str, enum.Enum):
    PENDING = "PENDING"
    ACTIVE = "ACTIVE"
    CLOSED = "CLOSED"


class ApplicationStatus(str, enum.Enum):
    APPLIED = "APPLIED"
    VIEWED = "VIEWED"
    INTERVIEW = "INTERVIEW"
    REJECTED = "REJECTED"
    HIRED = "HIRED"


class InterviewType(str, enum.Enum):
    ONSITE = "ONSITE"
    VIDEO = "VIDEO"
    PHONE = "PHONE"


class InterviewStatus(str, enum.Enum):
    PENDING = "PENDING"
    CONFIRMED = "CONFIRMED"
    CANCELLED = "CANCELLED"
    COMPLETED = "COMPLETED"


class MessageSenderType(str, enum.Enum):
    USER = "USER"
    COMPANY = "COMPANY"


class MessageType(str, enum.Enum):
    TEXT = "TEXT"
    QUICK_REPLY = "QUICK_REPLY"
    SYSTEM = "SYSTEM"


class NotificationReceiverType(str, enum.Enum):
    USER = "USER"
    COMPANY = "COMPANY"
    ADMIN = "ADMIN"


class ContentType(str, enum.Enum):
    POLICY = "POLICY"
    COURSE = "COURSE"


class ContentStatus(str, enum.Enum):
    DRAFT = "DRAFT"
    PUBLISHED = "PUBLISHED"


class AlertLevel(str, enum.Enum):
    HIGH = "HIGH"
    MEDIUM = "MEDIUM"
    LOW = "LOW"


class AlertStatus(str, enum.Enum):
    OPEN = "OPEN"
    PROCESSING = "PROCESSING"
    RESOLVED = "RESOLVED"


class TicketStatus(str, enum.Enum):
    PENDING = "PENDING"
    PROCESSING = "PROCESSING"
    RESOLVED = "RESOLVED"


class TicketSource(str, enum.Enum):
    C = "C"
    B = "B"


class TicketType(str, enum.Enum):
    INQUIRY = "INQUIRY"
    COMPLAINT = "COMPLAINT"
    SUGGESTION = "SUGGESTION"
