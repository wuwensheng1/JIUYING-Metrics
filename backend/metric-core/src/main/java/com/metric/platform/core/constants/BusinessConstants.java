package com.metric.platform.core.constants;

public final class BusinessConstants {
    private BusinessConstants() {}

    public static final class MetricDefaults {
        public static final String TYPE_ATOMIC = "atomic";
        public static final String TYPE_DERIVED = "derived";
        public static final String LIFECYCLE_PLANNING = "planning";
        public static final String DATA_RELIABILITY_MEDIUM = "medium";
        public static final int STATUS_ACTIVE = 1;
    }

    public static final class AlertDefaults {
        public static final int ESCALATION_TIMEOUT_MINUTES = 30;
        public static final int MAX_RETRY_COUNT = 3;
    }

    public static final class HotMetricWeights {
        public static final int APPLY_WEIGHT = 3;
        public static final int VIEW_WEIGHT = 1;
        public static final int SUBSCRIBE_WEIGHT = 2;
    }

    public static final class CatalogDefaults {
        public static final int HOT_METRIC_COUNT = 10;
        public static final int RECENT_METRIC_COUNT = 10;
    }

    public static final class Pagination {
        public static final int DEFAULT_PAGE = 1;
        public static final int DEFAULT_SIZE = 20;
        public static final int MAX_SIZE = 100;
    }
}
