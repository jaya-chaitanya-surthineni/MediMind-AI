package com.medimind.service;

import com.medimind.dto.Dtos.ParameterDto;
import com.medimind.entity.HealthParameter;

final class Mappers {
    private Mappers() {}

    static ParameterDto param(HealthParameter p) {
        return new ParameterDto(p.getId(), p.getDocument().getId(), p.getName(), p.getNormalizedName(), p.getValueNumeric(),
                p.getUnit(), p.getRefLow(), p.getRefHigh(), p.getStatus(), p.getPageNumber(), p.getMeasuredOn(), p.getSourceLine());
    }
}
