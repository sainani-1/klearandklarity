package com.klearity.guidance.repository;

import com.klearity.guidance.domain.AwarenessSession;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AwarenessSessionRepository extends JpaRepository<AwarenessSession, Long> {
    List<AwarenessSession> findByPublishedTrueOrderByStartsAtAsc();
    List<AwarenessSession> findAllByOrderByStartsAtDesc();
    java.util.Optional<AwarenessSession> findByMeetingId(String meetingId);
}
